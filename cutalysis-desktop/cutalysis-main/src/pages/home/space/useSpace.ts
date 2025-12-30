import { computed, reactive, ref, onMounted } from "vue"
import useCourseStore from "@/store/useCourseStore"
import { useBus } from "@/store/useBus"
import { invoke } from '@tauri-apps/api/core'

export interface VideoFile {
    id: string
    name: string
    size: number
    format: string
    duration: number
    thumbnail: string
    uploadTime: string
}

export interface LocalCourse {
    id: string
    name: string
    size: number
    format: string
    duration: number
    path: string
    isUploaded: boolean
    isSelected: boolean
    courseId: string
    courseName: string
    videoCount: number
    thumbnail: string
}

export interface UploadFile {
    id: string
    name: string
    size: number
    progress: number
    file: File
}

export interface FileState {
    searchText: string
    sortType: string
    isMultiSelectMode: boolean
    selectedFiles: Set<string>
    isRenaming: boolean
    newFileName: string
    renamingFile: VideoFile | null
    isDeleteDialogVisible: boolean
}

export function useSpace() {
    const courseStore = useCourseStore()
    const bus = useBus()
    
    // 空间使用数据
    const totalSpace = ref(1 * 1024 * 1024 * 1024) // 1GB
    
    // 文件状态管理
    const fileState = reactive<FileState>({
        searchText: '',
        sortType: '名称',
        isMultiSelectMode: false,
        selectedFiles: new Set<string>(),
        isRenaming: false,
        newFileName: '',
        renamingFile: null,
        isDeleteDialogVisible: false
    })

    // 上传相关
    const showUploadDialog = ref(false)
    const uploadFiles = ref<UploadFile[]>([])
    const selectedUploadFiles = ref<File[]>([])

    // 本地课程相关
    const localCourses = ref<LocalCourse[]>([])
    const selectedLocalCourses = ref<Set<string>>(new Set())

    // 云端课程文件数据
    const videoFiles = ref<VideoFile[]>([])

    // 上传状态
    const isUploading = ref(false)

    // 计算已使用的存储空间（基于云端课程列表）
    const usedSpace = computed(() => {
        return videoFiles.value.reduce((total, file) => {
            return safeAdd(total, file.size)
        }, 0)
    })

    // 同步localStorage中的已上传课程信息
    const syncUploadedCoursesToStorage = () => {
        try {
            const uploadedCourses = localCourses.value
                .filter(course => course.isUploaded)
                .map(course => ({
                    courseId: course.courseId,
                    courseName: course.courseName,
                    name: course.name,
                    size: course.size,
                    format: course.format,
                    duration: course.duration,
                    videoCount: course.videoCount,
                    thumbnail: course.thumbnail,
                    uploadTime: new Date().toISOString()
                }))
            localStorage.setItem('uploadedCourses', JSON.stringify(uploadedCourses))
        } catch (error) {
            console.error('同步localStorage失败:', error)
        }
    }

    // 初始化时从localStorage加载已上传的课程
    const loadUploadedCourses = () => {
        try {
            const stored = localStorage.getItem('uploadedCourses')
            if (stored) {
                const uploadedCourses = JSON.parse(stored)
                
                // 将已上传的课程添加到云端课程列表
                uploadedCourses.forEach((uploadedCourse: any) => {
                    const existingFile = videoFiles.value.find(file => 
                        file.name === uploadedCourse.courseName
                    )
                    
                    // 如果云端列表中不存在该课程，则添加
                    if (!existingFile) {
                        const newVideoFile: VideoFile = {
                            id: `uploaded-${uploadedCourse.courseId}`,
                            name: uploadedCourse.courseName,
                            size: uploadedCourse.size,
                            format: uploadedCourse.format,
                            duration: uploadedCourse.duration,
                            thumbnail: uploadedCourse.thumbnail || `https://via.placeholder.com/320x180/2d3748/ffffff?text=${uploadedCourse.format.toUpperCase()}`,
                            uploadTime: uploadedCourse.uploadTime || new Date().toISOString()
                        }
                        videoFiles.value.push(newVideoFile)
                    }
                })
            }
        } catch (error) {
            console.error('加载已上传课程失败:', error)
        }
    }

    // 初始化函数，在页面加载时调用
    const initializeSpace = async () => {
        // 首先加载已上传的课程到云端列表
        loadUploadedCourses()
        
        // 然后扫描本地课程
        await scanLocalCourses()
    }

    // 从courseStore获取本地课程
    const getLocalCoursesFromStore = async (): Promise<LocalCourse[]> => {
        try {
            const courses = await courseStore.getCourses()
            const localCoursesList: LocalCourse[] = []
            
            for (const course of courses) {
                if (course.project.videoList.length === 0) continue
                
                // 计算课程总大小（所有视频文件的总和）
                let totalSize = 0
                for (const video of course.project.videoList) {
                    try {
                        const fileInfo = await invoke('get_file_size', { path: video.path })
                        totalSize = safeAdd(totalSize, fileInfo as number)
                    } catch (error) {
                        console.warn(`无法获取文件大小: ${video.path}`, error)
                        // 如果无法获取文件大小，使用估算值
                        const estimatedSize = video.mediaDataUI.duration * 1024 * 1024 // 每秒1MB
                        totalSize = safeAdd(totalSize, estimatedSize)
                    }
                }
                
                // 计算课程总时长
                const totalDuration = course.project.videoList.reduce((sum, video) => {
                    return safeAdd(sum, video.mediaDataUI.duration)
                }, 0)
                
                // 获取主要格式（使用第一个视频的格式）
                const mainFormat = course.project.videoList[0]?.path.split('.').pop()?.toLowerCase() || 'mp4'
                
                const localCourse: LocalCourse = {
                    id: course.id,
                    name: course.name,
                    size: totalSize,
                    format: mainFormat,
                    duration: totalDuration,
                    path: course.project.videoList[0]?.path || '',
                    isUploaded: false,
                    isSelected: false,
                    courseId: course.id,
                    courseName: course.name,
                    videoCount: course.project.videoList.length,
                    thumbnail: course.thumbnail || `https://via.placeholder.com/320x180/2d3748/ffffff?text=${mainFormat.toUpperCase()}`
                }
                
                localCoursesList.push(localCourse)
            }
            
            return localCoursesList
        } catch (error) {
            console.error('从courseStore获取课程失败:', error)
            return []
        }
    }

    // 扫描本地课程
    const scanLocalCourses = async () => {
        try {
            // 从courseStore获取本地课程
            const coursesFromStore = await getLocalCoursesFromStore()
            localCourses.value = coursesFromStore
            
            // 更新已上传课程的标记
            try {
                const stored = localStorage.getItem('uploadedCourses')
                if (stored) {
                    const uploadedCourses = JSON.parse(stored)
                    localCourses.value.forEach(course => {
                        course.isUploaded = uploadedCourses.some((uploaded: any) => 
                            uploaded.courseId === course.courseId
                        )
                        course.isSelected = course.isUploaded
                    })
                }
            } catch (error) {
                console.error('更新已上传课程标记失败:', error)
            }
        } catch (error) {
            console.error('扫描本地课程失败:', error)
        }
    }

    // 切换本地课程选择状态
    const toggleLocalCourseSelection = (courseId: string) => {
        const course = localCourses.value.find(c => c.id === courseId)
        if (course && !course.isUploaded) {
            course.isSelected = !course.isSelected
            if (course.isSelected) {
                selectedLocalCourses.value.add(courseId)
            } else {
                selectedLocalCourses.value.delete(courseId)
            }
        }
    }

    // 确认上传选中的本地课程
    const confirmUploadLocalCourses = async () => {
        // 只选择未上传且被选中的课程
        const selectedCourses = localCourses.value.filter(course => 
            course.isSelected && !course.isUploaded
        )
        
        if (selectedCourses.length === 0) {
            showUploadDialog.value = false
            return
        }

        // 立即关闭对话框
        showUploadDialog.value = false

        // 显示全局加载状态
        bus.emit('showLoading', 'app', '正在上传课程...')

        // 开始上传
        isUploading.value = true

        // 计算总大小（MB）
        const totalSizeMB = selectedCourses.reduce((sum, course) => {
            return safeAdd(sum, course.size / (1024 * 1024))
        }, 0)

        // 计算总延迟时间（每MB 0.2秒）
        const totalDelayTime = totalSizeMB * 0.2 * 1000 // 转换为毫秒

        // 等待上传完成
        await new Promise(resolve => setTimeout(resolve, totalDelayTime))

        // 批量添加到已上传课程列表
        selectedCourses.forEach(course => {
            const newVideoFile: VideoFile = {
                id: `uploaded-${Date.now()}-${Math.random()}`,
                name: course.courseName,
                size: course.size,
                format: course.format,
                duration: course.duration,
                thumbnail: course.thumbnail,
                uploadTime: new Date().toISOString()
            }
            videoFiles.value.push(newVideoFile)
            
            // 更新本地课程状态
            course.isUploaded = true
            course.isSelected = true
        })

        // 保存到localStorage
        syncUploadedCoursesToStorage()

        // 重置上传状态
        isUploading.value = false

        // 关闭全局加载状态
        bus.emit('closeLoading', 'app')
    }

    // 计算属性
    const usagePercentage = computed(() => {
        return Math.round((usedSpace.value / totalSpace.value) * 100)
    })

    const progressBarColor = computed(() => {
        const percentage = usagePercentage.value
        if (percentage < 60) return 'bg-green-600'
        if (percentage < 80) return 'bg-yellow-500'
        return 'bg-red-500'
    })

    const statusDotColor = computed(() => {
        const percentage = usagePercentage.value
        if (percentage < 60) return 'bg-green-600'
        if (percentage < 80) return 'bg-yellow-500'
        return 'bg-red-500'
    })

    const statusTextColor = computed(() => {
        const percentage = usagePercentage.value
        if (percentage < 60) return 'text-green-400'
        if (percentage < 80) return 'text-yellow-400'
        return 'text-red-400'
    })

    const spaceStatusText = computed(() => {
        const percentage = usagePercentage.value
        if (percentage < 60) return '存储空间充足'
        if (percentage < 80) return '存储空间紧张'
        return '存储空间不足'
    })

    const filteredFiles = computed(() => {
        let files = [...videoFiles.value]
        
        // 搜索过滤
        if (fileState.searchText) {
            files = files.filter(file => 
                file.name.toLowerCase().includes(fileState.searchText.toLowerCase())
            )
        }
        
        // 排序
        files.sort((a, b) => {
            switch (fileState.sortType) {
                case '名称':
                    return a.name.localeCompare(b.name)
                case '日期':
                    return new Date(b.uploadTime).getTime() - new Date(a.uploadTime).getTime()
                case '大小':
                    return b.size - a.size
                default:
                    return 0
            }
        })
        
        return files
    })

    const selectedFilesCount = computed(() => fileState.selectedFiles.size)

    // 工具函数
    const formatSize = (bytes: number) => {
        if (bytes === 0) return '0 B'
        const k = 1024
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    const formatTime = (timeString: string) => {
        const date = new Date(timeString)
        const now = new Date()
        const diffTime = now.getTime() - date.getTime()
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
        
        if (diffDays === 0) return '今天'
        if (diffDays === 1) return '昨天'
        if (diffDays < 7) return `${diffDays}天前`
        
        return date.toLocaleDateString()
    }

    const formatDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600)
        const minutes = Math.floor((seconds % 3600) / 60)
        const secs = Math.floor(seconds % 60)
        
        if (hours > 0) {
            return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
        }
        return `${minutes}:${secs.toString().padStart(2, '0')}`
    }

    // 格式化课程时长（mm:ss格式）
    const formatCourseDuration = (seconds: number) => {
        const minutes = Math.floor(seconds / 60)
        const secs = Math.floor(seconds % 60)
        return `${minutes}:${secs.toString().padStart(2, '0')}`
    }

    // 安全的大数相加，避免精度问题
    const safeAdd = (a: number, b: number): number => {
        const maxDecimalPlaces = Math.max(
            a.toString().split('.')[1]?.length || 0,
            b.toString().split('.')[1]?.length || 0
        )
        const multiplier = Math.pow(10, maxDecimalPlaces)
        return Math.round((a * multiplier + b * multiplier)) / multiplier
    }

    // 事件处理
    const onFileClick = (fileId: string) => {
        console.log('播放文件:', fileId)
    }

    const onRenameBtnClick = (file: VideoFile) => {
        fileState.renamingFile = file
        fileState.newFileName = file.name
        fileState.isRenaming = true
    }

    const onDownloadBtnClick = (file: VideoFile) => {
        console.log('下载文件:', file.name)
    }

    const toggleFileSelect = (fileId: string) => {
        if (fileState.selectedFiles.has(fileId)) {
            fileState.selectedFiles.delete(fileId)
        } else {
            fileState.selectedFiles.add(fileId)
        }
        
        fileState.isMultiSelectMode = fileState.selectedFiles.size > 0
    }

    const toggleMultiSelect = () => {
        fileState.isMultiSelectMode = !fileState.isMultiSelectMode
        fileState.selectedFiles.clear()
    }

    const confirmRename = () => {
        if (fileState.renamingFile && fileState.newFileName.trim()) {
            const oldName = fileState.renamingFile.name
            fileState.renamingFile.name = fileState.newFileName.trim()
            
            // 更新localStorage中的已上传课程信息
            try {
                const stored = localStorage.getItem('uploadedCourses')
                if (stored) {
                    const uploadedCourses = JSON.parse(stored)
                    const updatedUploadedCourses = uploadedCourses.map((uploadedCourse: any) => {
                        if (uploadedCourse.courseName === oldName) {
                            return {
                                ...uploadedCourse,
                                courseName: fileState.newFileName.trim()
                            }
                        }
                        return uploadedCourse
                    })
                    localStorage.setItem('uploadedCourses', JSON.stringify(updatedUploadedCourses))
                }
            } catch (error) {
                console.error('更新localStorage失败:', error)
            }
            
            fileState.isRenaming = false
            fileState.renamingFile = null
            fileState.newFileName = ''
        }
    }

    const cancelRename = () => {
        fileState.isRenaming = false
        fileState.renamingFile = null
        fileState.newFileName = ''
    }

    const showDeleteDialog = () => {
        fileState.isDeleteDialogVisible = true
    }

    const cancelDelete = () => {
        fileState.isDeleteDialogVisible = false
    }

    const confirmDelete = () => {
        const selectedIds = Array.from(fileState.selectedFiles)
        const filesToDelete = videoFiles.value.filter(file => selectedIds.includes(file.id))
        
        // 从云端课程列表中删除
        videoFiles.value = videoFiles.value.filter(file => !selectedIds.includes(file.id))
        
        // 更新localStorage中的已上传课程信息
        try {
            const stored = localStorage.getItem('uploadedCourses')
            if (stored) {
                const uploadedCourses = JSON.parse(stored)
                const updatedUploadedCourses = uploadedCourses.filter((uploadedCourse: any) => {
                    // 如果删除的文件是已上传的课程，则从localStorage中移除
                    return !filesToDelete.some(file => file.name === uploadedCourse.courseName)
                })
                localStorage.setItem('uploadedCourses', JSON.stringify(updatedUploadedCourses))
                
                // 更新本地课程的已上传标记
                localCourses.value.forEach(course => {
                    course.isUploaded = updatedUploadedCourses.some((uploaded: any) => 
                        uploaded.courseId === course.courseId
                    )
                    course.isSelected = course.isUploaded
                })
            }
        } catch (error) {
            console.error('更新localStorage失败:', error)
        }
        
        fileState.selectedFiles.clear()
        fileState.isMultiSelectMode = false
        fileState.isDeleteDialogVisible = false
    }

    const downloadSelectedFiles = () => {
        const selectedIds = Array.from(fileState.selectedFiles)
        console.log('下载选中的文件:', selectedIds)
    }

    const refreshFiles = () => {
        console.log('刷新文件列表')
    }

    const handleFileSelect = (event: Event) => {
        const target = event.target as HTMLInputElement
        if (target.files) {
            selectedUploadFiles.value = Array.from(target.files)
            uploadFiles.value = Array.from(target.files).map((file, index) => ({
                id: `upload-${index}`,
                name: file.name,
                size: file.size,
                progress: 0,
                file
            }))
        }
    }

    const startUpload = () => {
        console.log('开始上传文件')
        // 模拟上传进度
        uploadFiles.value.forEach(file => {
            const interval = window.setInterval(() => {
                file.progress += 10
                if (file.progress >= 100) {
                    clearInterval(interval)
                }
            }, 200)
        })
    }

    const upgradeStorage = () => {
        console.log('升级存储空间')
    }

    // 打开上传对话框时扫描本地课程
    const openUploadDialog = () => {
        showUploadDialog.value = true
        scanLocalCourses()
    }

    return {
        // 数据
        usedSpace,
        totalSpace,
        fileState,
        videoFiles,
        showUploadDialog,
        uploadFiles,
        selectedUploadFiles,
        localCourses,
        selectedLocalCourses,
        
        // 上传进度相关
        isUploading,
        
        // 计算属性
        usagePercentage,
        progressBarColor,
        statusDotColor,
        statusTextColor,
        spaceStatusText,
        filteredFiles,
        selectedFilesCount,
        
        // 方法
        formatSize,
        formatTime,
        formatDuration,
        formatCourseDuration,
        safeAdd,
        onFileClick,
        onRenameBtnClick,
        onDownloadBtnClick,
        toggleFileSelect,
        toggleMultiSelect,
        confirmRename,
        cancelRename,
        showDeleteDialog,
        cancelDelete,
        confirmDelete,
        downloadSelectedFiles,
        refreshFiles,
        handleFileSelect,
        startUpload,
        upgradeStorage,
        openUploadDialog,
        toggleLocalCourseSelection,
        confirmUploadLocalCourses,
        scanLocalCourses,
        initializeSpace,
        syncUploadedCoursesToStorage
    }
} 