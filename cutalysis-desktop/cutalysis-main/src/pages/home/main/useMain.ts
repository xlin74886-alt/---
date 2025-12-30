import { useBus } from '@/store/useBus';
import useProjectManager from '@/store/useCourseStore';
import { computed, reactive, watch } from 'vue';
import { useRouter } from 'vue-router';
import type { CourseVO } from '@/models/core/VO/CourseVO';

export default function useMain() {
    const pm = useProjectManager()
    const bus = useBus()
    const router = useRouter()

    const state = reactive({
        searchText: '',
        isRenaming: false,
        renamingCourse: null as CourseVO | null,
        newCourseName: '',
        isMultiSelectMode: false,
        selectedCourses: new Set<string>(),
        isDeleteDialogVisible: false,
        sortType: '名称',
    })
    const filteredCourses = reactive<CourseVO[]>([])

    watch(() => pm.updatedSignal, async () => {
        filteredCourses.splice(0, filteredCourses.length, ...(await pm.getCourses())
            .filter(course => 
                course.name.toLowerCase().includes(state.searchText.toLowerCase())
            )
            .sort((a, b) => {
                if (a.favorite !== b.favorite) {
                    return b.favorite ? 1 : -1
                }
                switch (state.sortType) {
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
        )
        console.log('watch updatedSignal', filteredCourses)
    }, { immediate: true })
    const selectedCount = computed(() => state.selectedCourses.size)
    
    return {
        courses: filteredCourses,
        state,
        selectedCount,
        
        toggleFavorite,
        onRenameBtnClick,
        onBackupBtnClick,
        confirmRename,
        cancelRename,
        toggleMultiSelect,
        toggleCourseSelect,
        showDeleteDialog,
        confirmDelete,
        cancelDelete,
        formatTime,
        onCourseClick,
    }

    function formatTime(time: string) {
        // 假设时间格式为 "YYYY年MM月DD日HH时mm分"
        const match = time.match(/(\d+)月(\d+)日 - (\d+):(\d+)/)
        if (!match) return time
        return `${match[1]}月${match[2]}日`
    }

    async function onCourseClick(courseId: string) {
        if (state.isMultiSelectMode) {
            toggleCourseSelect(courseId)
            return
        }

        pm.currentCourseId = courseId
        await router.push('/work')
    }

    function showDeleteDialog() {
        state.isDeleteDialogVisible = true
    }

    function cancelDelete() {
        state.isDeleteDialogVisible = false
    }

    async function confirmDelete() {
        try {
            for (const courseId of state.selectedCourses) {
                await pm.deleteCourse(courseId)
            }
            bus.emit('message', '删除成功')
            state.selectedCourses.clear()
            state.isMultiSelectMode = false
            state.isDeleteDialogVisible = false
        } catch (error) {
            bus.emit('message', '删除失败', 'error')
        }
    }
    
    function toggleFavorite(courseId: string) {
        const index = filteredCourses.findIndex(c => c.id === courseId)
        if (index === -1) return

        const course = {...filteredCourses[index]}
        course.favorite = !course.favorite
        pm.updateCourse(course)
    }

    function onRenameBtnClick(course: CourseVO) {
        state.isRenaming = true
        state.renamingCourse = course
        state.newCourseName = course.name
    }

    function confirmRename() {
        if (!state.newCourseName.trim()) return
        
        const course = state.renamingCourse
        if (course) {
            course.name = state.newCourseName.trim()
            pm.updateCourse(course).then(() => {
                bus.emit('message', '重命名成功')
            }).catch(() => {
                bus.emit('message', '重命名失败', 'error')
            })
        }
        
        cancelRename()
    }

    function cancelRename() {
        state.isRenaming = false
        state.renamingCourse = null
        state.newCourseName = ''
    }

    function onBackupBtnClick(course: CourseVO) {
        const date = new Date()
        const backupName = `${course.name}_备份_${date.getFullYear()}${date.getMonth() + 1}${date.getDate()}`
        
        const backupCourse: CourseVO = {
            ...course,
            id: crypto.randomUUID(),
            name: backupName,
            time: `${date.getMonth() + 1}月${date.getDate()}日 - ${date.getHours()}:${date.getMinutes()}`,
            project: {
                videoList: course.project.videoList.map(video => ({
                    path: video.path,
                    tabUI: { ...video.tabUI },
                    mediaDataUI: { ...video.mediaDataUI },
                    timeline: JSON.parse(JSON.stringify(video.timeline)),
                    detail: JSON.parse(JSON.stringify(video.detail))
                })),
                knowledge: {
                    id: course.project.knowledge.id,
                    list: course.project.knowledge.list.map(knowledge => ({
                        path: knowledge.path,
                        subtitle: JSON.parse(JSON.stringify(knowledge.subtitle)),
                        extract: JSON.parse(JSON.stringify(knowledge.extract))
                    }))
                }
            }
        }

        pm.createCourse(backupCourse).then(() => {
            bus.emit('message', '备份成功')
        }).catch(() => {
            bus.emit('message', '备份失败', 'error')
        })
    }

    function toggleMultiSelect() {
        state.isMultiSelectMode = !state.isMultiSelectMode
        if (!state.isMultiSelectMode) {
            state.selectedCourses.clear()
        }
    }

    function toggleCourseSelect(courseId: string) {
        if (state.selectedCourses.has(courseId)) {
            state.selectedCourses.delete(courseId)
            if (state.selectedCourses.size === 0) {
                state.isMultiSelectMode = false
            }
        } else {
            state.selectedCourses.add(courseId)
            state.isMultiSelectMode = true
        }
    }
}
