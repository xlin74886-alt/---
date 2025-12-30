import { reactive, computed, type Ref } from 'vue'
import { useRouter } from 'vue-router'
import useProjectManager from '@/store/useCourseStore'
import { useBus } from '@/store/useBus'
import type { CourseVO } from '@/models/core/VO/CourseVO'
import type { Group } from '../types'

export default function useGroupCourse(selectedGroup: Ref<Group | null>) {
    const pm = useProjectManager()
    const bus = useBus()
    const router = useRouter()

    // 课程相关的状态
    const courseState = reactive({
        searchText: '',
        isRenaming: false,
        renamingCourse: null as CourseVO | null,
        newCourseName: '',
        isMultiSelectMode: false,
        selectedCourses: new Set<string>(),
        isDeleteDialogVisible: false,
        sortType: '名称',
    })

    // 模拟的课程数据存储（移除favorite字段）
    const mockCoursesData = reactive<CourseVO[]>([
        {
            id: 'group-course-1',
            name: '前端开发基础课程',
            time: '12月15日 - 14:30',
            favorite: false, // 保留字段但不使用
            thumbnail: 'https://via.placeholder.com/300x200/333/fff?text=Course+1',
            project: {
                videoList: [
                    { 
                        path: '/path/to/video1.mp4', 
                        tabUI: { name: 'Video 1', path: '/path/to/video1.mp4', using: true }, 
                        mediaDataUI: { 
                            id: 'video1', 
                            thumbnail: 'https://via.placeholder.com/300x200/333/fff?text=Video+1',
                            durationStr: '10:30',
                            name: 'Video 1',
                            duration: 630,
                            path: '/path/to/video1.mp4',
                            fps: 30,
                            aspect: 16/9
                        }, 
                        timeline: { trackList: [] }, 
                        detail: {} 
                    },
                    { 
                        path: '/path/to/video2.mp4', 
                        tabUI: { name: 'Video 2', path: '/path/to/video2.mp4', using: false }, 
                        mediaDataUI: { 
                            id: 'video2', 
                            thumbnail: 'https://via.placeholder.com/300x200/333/fff?text=Video+2',
                            durationStr: '15:20',
                            name: 'Video 2',
                            duration: 920,
                            path: '/path/to/video2.mp4',
                            fps: 30,
                            aspect: 16/9
                        }, 
                        timeline: { trackList: [] }, 
                        detail: {} 
                    },
                    { 
                        path: '/path/to/video3.mp4', 
                        tabUI: { name: 'Video 3', path: '/path/to/video3.mp4', using: false }, 
                        mediaDataUI: { 
                            id: 'video3', 
                            thumbnail: 'https://via.placeholder.com/300x200/333/fff?text=Video+3',
                            durationStr: '8:45',
                            name: 'Video 3',
                            duration: 525,
                            path: '/path/to/video3.mp4',
                            fps: 30,
                            aspect: 16/9
                        }, 
                        timeline: { trackList: [] }, 
                        detail: {} 
                    }
                ]
            }
        },
        {
            id: 'group-course-2',
            name: 'React进阶课程',
            time: '12月10日 - 16:20',
            favorite: false, // 保留字段但不使用
            thumbnail: 'https://via.placeholder.com/300x200/444/fff?text=Course+2',
            project: {
                videoList: [
                    { 
                        path: '/path/to/react1.mp4', 
                        tabUI: { name: 'React Basics', path: '/path/to/react1.mp4', using: true }, 
                        mediaDataUI: { 
                            id: 'react1', 
                            thumbnail: 'https://via.placeholder.com/300x200/444/fff?text=React+1',
                            durationStr: '25:10',
                            name: 'React Basics',
                            duration: 1510,
                            path: '/path/to/react1.mp4',
                            fps: 30,
                            aspect: 16/9
                        }, 
                        timeline: { trackList: [] }, 
                        detail: {} 
                    },
                    { 
                        path: '/path/to/react2.mp4', 
                        tabUI: { name: 'React Hooks', path: '/path/to/react2.mp4', using: false }, 
                        mediaDataUI: { 
                            id: 'react2', 
                            thumbnail: 'https://via.placeholder.com/300x200/444/fff?text=React+2',
                            durationStr: '18:30',
                            name: 'React Hooks',
                            duration: 1110,
                            path: '/path/to/react2.mp4',
                            fps: 30,
                            aspect: 16/9
                        }, 
                        timeline: { trackList: [] }, 
                        detail: {} 
                    }
                ]
            }
        }
    ])

    // 计算属性
    const selectedCount = computed(() => courseState.selectedCourses.size)

    // 模拟小组课程数据 - 实际项目中应该根据selectedGroup从API获取
    const groupCourses = computed(() => {
        // 这里应该是根据selectedGroup.value?.id获取该小组的课程
        // 目前使用模拟数据
        if (!selectedGroup.value) return []
        
        return mockCoursesData
            .filter(course => 
                course.name.toLowerCase().includes(courseState.searchText.toLowerCase())
            )
            .sort((a, b) => {
                // 移除收藏相关的排序逻辑
                switch (courseState.sortType) {
                    case '名称':
                        return a.name.localeCompare(b.name)
                    case '日期':
                        return new Date(b.time).getTime() - new Date(a.time).getTime()
                    case '大小':
                        return b.project.videoList.length - a.project.videoList.length
                    default:
                        return 0
                }
            })
    })

    // 课程相关方法
    function formatTime(time: string) {
        const match = time.match(/(\d+)月(\d+)日 - (\d+):(\d+)/)
        if (!match) return time
        return `${match[1]}月${match[2]}日`
    }

    async function onCourseClick(courseId: string) {
        if (courseState.isMultiSelectMode) {
            toggleCourseSelect(courseId)
            return
        }

        pm.currentCourseId = courseId
        await router.push('/work')
    }

    function onRenameBtnClick(course: CourseVO) {
        courseState.isRenaming = true
        courseState.renamingCourse = course
        courseState.newCourseName = course.name
    }

    function confirmRename() {
        if (!courseState.newCourseName.trim()) return
        
        const course = courseState.renamingCourse
        if (course) {
            course.name = courseState.newCourseName.trim()
            // 这里应该调用API更新课程名称
            bus.emit('message', '重命名成功')
        }
        
        cancelRename()
    }

    function cancelRename() {
        courseState.isRenaming = false
        courseState.renamingCourse = null
        courseState.newCourseName = ''
    }

    function onBackupBtnClick(course: CourseVO) {
        const date = new Date()
        const backupName = `${course.name}_备份_${date.getFullYear()}${date.getMonth() + 1}${date.getDate()}`
        
        // 这里应该调用API创建课程备份
        console.log('备份课程:', backupName)
        bus.emit('message', '备份成功')
    }

    function toggleMultiSelect() {
        courseState.isMultiSelectMode = !courseState.isMultiSelectMode
        if (!courseState.isMultiSelectMode) {
            courseState.selectedCourses.clear()
        }
    }

    function toggleCourseSelect(courseId: string) {
        if (courseState.selectedCourses.has(courseId)) {
            courseState.selectedCourses.delete(courseId)
            if (courseState.selectedCourses.size === 0) {
                courseState.isMultiSelectMode = false
            }
        } else {
            courseState.selectedCourses.add(courseId)
            courseState.isMultiSelectMode = true
        }
    }

    function showDeleteDialog() {
        courseState.isDeleteDialogVisible = true
    }

    function cancelDelete() {
        courseState.isDeleteDialogVisible = false
    }

    function confirmDelete() {
        // 这里应该调用API删除选中的课程
        console.log('删除课程:', Array.from(courseState.selectedCourses))
        bus.emit('message', '删除成功')
        courseState.selectedCourses.clear()
        courseState.isMultiSelectMode = false
        courseState.isDeleteDialogVisible = false
    }

    function importCourse() {
        console.log('导入课程')
        // 这里可以打开导入课程对话框
    }

    function createCourse() {
        console.log('创建课程')
        // 这里可以打开创建课程对话框
    }

    return {
        // 状态
        courseState,
        
        // 计算属性
        selectedCount,
        groupCourses,
        
        // 方法
        formatTime,
        onCourseClick,
        onRenameBtnClick,
        confirmRename,
        cancelRename,
        onBackupBtnClick,
        toggleMultiSelect,
        toggleCourseSelect,
        showDeleteDialog,
        cancelDelete,
        confirmDelete,
        importCourse,
        createCourse,
    }
} 