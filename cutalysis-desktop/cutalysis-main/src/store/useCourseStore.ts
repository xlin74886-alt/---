import thumbnail from "@/assets/imgs/thumbnail.jpg"
import { reactive, ref } from "vue";
import { defineStore } from "pinia";
import { useBus } from "./useBus";
import type { CourseVO } from "@/models/core/VO/CourseVO";
import CourseStorage from "@/utils/CourseStorage";
import type { MetaData, MetaDataVO, TabVO, WorkKnowledge } from "@/models/core/VO/WorkProjectVO";
import type { TimelinePO } from "@/models/core/PO/TimelinePO";
import type { DetailPO } from "@/models/core/PO/DetailPO";

const MAX_RECENT_COURSES = 5

export default defineStore('useProjectManager', () => {
    const bus = useBus()

    const currentCourseId = ref("")
    const updatedSignal = ref(0)
    const recentCourses = reactive<CourseVO[]>([])

    const courseStorage = CourseStorage.getInstance()
    const common = {
        triggerUpdate() {
            updatedSignal.value++
            console.log('updatedSignal')
        }
    }

    return {
        currentCourseId,
        recentCourses,
        updatedSignal,

        init,
        getCourses,
        getCourse,
        createCourse,
        deleteCourse,
        updateCourse,
        openCourse,
        getFileList,
        getMetaData,
        updateFileList,
        getTabList,
        updateTabList,
        getTimelineStorage,
        updateTimeline,
        getDetailStorage,
        updateDetail,
        connectKnowledge,
    }

    async function init() {
        await courseStorage.initialize()
        const courses = await getCourses()
        courses.splice(0, courses.length, ...(await courseStorage.getAllCourses()))
        console.log(courses)
        
        const recentIds = JSON.parse(localStorage.getItem('recentCourses') || '[]')
        recentCourses.splice(0, recentCourses.length, 
            ...recentIds
                .map((id: string) => courses.find(c => c.id === id))
                .filter(Boolean)
                .slice(0, MAX_RECENT_COURSES)
        )
    }

    async function getCourses() {
        return await courseStorage.getAllCourses()
    }

    async function getCourse(courseId: string = currentCourseId.value) {
        return await courseStorage.getCourse(courseId)
    }

    async function createCourse(course?: CourseVO) {
        const date = new Date()
        const name = `未命名_${date.getFullYear()}年${date.getMonth() + 1}月`
        const time = `${date.getMonth() + 1}月${date.getDate()}日 - ${date.getHours()}:${date.getMinutes()}`
        course = course ?? {
            id: crypto.randomUUID(),
            name: name,
            favorite: false,
            time: time,
            thumbnail: thumbnail,
            project: {
                videoList: [],
                knowledge: {
                    id: crypto.randomUUID(),
                    list: []
                }
            }
        }
        await courseStorage.addCourse(course)
        await openCourse(course.id)
        return course
    }

    async function deleteCourse(courseId: string) {
        await courseStorage.deleteCourse(courseId)
        common.triggerUpdate()
    }

    async function updateCourse(updates: CourseVO) {
        await courseStorage.updateCourse(updates)
        common.triggerUpdate()
        if (updates.name !== undefined) {
            const recentIndex = recentCourses.findIndex(c => c.id === updates.id)
            if (recentIndex !== -1) {
                recentCourses[recentIndex].name = updates.name
                localStorage.setItem('recentCourses', JSON.stringify(recentCourses.map(c => c.id)))
            }
        }
    }

    async function openCourse(courseId: string) {
        if (!courseId) return null

        const course = await getCourse(courseId)
        if (!course) return null

        if (currentCourseId.value === courseId) {
            return course
        }

        currentCourseId.value = courseId
        common.triggerUpdate()
        
        const index = recentCourses.findIndex(c => c.id === courseId)
        if (index !== -1) {
            recentCourses.splice(index, 1)
        }
        recentCourses.unshift(course)
        if (recentCourses.length > MAX_RECENT_COURSES) {
            recentCourses.pop()
        }

        localStorage.setItem('recentCourses', JSON.stringify(recentCourses.map(c => c.id)))

        return course
    }

    async function getFileList() {
        const course = await getCourse()
        if (!course) return []
        return course.project.videoList.map(v => v.mediaDataUI)
    }

    async function getMetaData(path: string) {
        const fileList = await getFileList()
        return fileList.find((m: MetaData) => m.path === path)
    }

    async function updateFileList(fileList: MetaDataVO[]) {
        const course = await getCourse()
        if (!course) return
        course.project.videoList = course.project.videoList.filter(video => {
            const matchingFile = fileList.find(file => file.path === video.path)
            if (matchingFile) {
                video.mediaDataUI = { ...matchingFile }
                return true
            }
            return false
        })
        fileList.forEach(file => {
            const exists = course.project.videoList.some(video => video.path === file.path)
            if (!exists) {
                course.project.videoList.push({
                    path: file.path,
                    tabUI: {
                        name: file.name,
                        path: file.path,
                        using: false
                    },
                    mediaDataUI: { ...file },
                    timeline: {
                        trackList: []
                    },
                    detail: {}
                })
            }
        })

        const videoFile = fileList.find(file => file.fps > 0)
        if (videoFile?.thumbnail) {
            course.thumbnail = videoFile.thumbnail
        }

        await courseStorage.updateCourse(course)
        common.triggerUpdate()
    }

    async function getTabList() {
        const course = await getCourse()
        if (!course) return []
        return course.project.videoList.map(v => v.tabUI)
    }

    async function updateTabList(tabList: TabVO[]) {
        const course = await getCourse()
        if (!course) return
        course.project.videoList.forEach(video => {
            const marchingTab = tabList.find(tab => tab.path === video.path)
            if (marchingTab) {
                video.tabUI = { ...marchingTab }
            }
        })

        await courseStorage.updateCourse(course)
        common.triggerUpdate()
    }

    async function getTimelineStorage(path: string) {
        return (await getCourse())
            ?.project.videoList.find(v => v.path === path)
            ?.timeline
    }

    async function updateTimeline(path: string, timeline: TimelinePO) {
        const course = await getCourse()
        if (!course) return
        const video = course.project.videoList.find(v => v.path === path)
        if (video) {
            video.timeline = timeline
        }
        await courseStorage.updateCourse(course)
        common.triggerUpdate()
    }

    async function getDetailStorage(path: string) {
        const course = await getCourse()
        if (!course) return
        const video =  course.project.videoList.find(v => v.path === path)
        console.log(video)
        if (!video) return
        return video.detail
    }

    async function updateDetail(path: string, detail: DetailPO) {
        const course = await getCourse()
        if (!course) return
        const video = course.project.videoList.find(v => v.path === path)
        if (video) {
            video.detail = detail
        }
        await courseStorage.updateCourse(course)
        common.triggerUpdate()
    }

    async function connectKnowledge(path: string) {
        const course = await getCourse()
        if (!course) return
        const video = course.project.videoList.find(v => v.path === path)
        if (video && video.detail) {
            const knowledge: WorkKnowledge = {
                path: path,
                subtitle: video.detail.subtitle!,
                extract: video.detail.extract!
            }
            if (knowledge.subtitle && knowledge.extract) {
                course.project.knowledge.list.push(knowledge)
            }
        }
        await courseStorage.updateCourse(course)
        common.triggerUpdate()
    }
})