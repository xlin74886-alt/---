import { nextTick, reactive, ref, onBeforeUnmount, type Ref } from "vue"
import useProjectManager from "@/store/useCourseStore"
import { useBus } from "@/store/useBus"
import { useRouter } from "vue-router"
import { getVideoDownloadPPTUrl, getVideoExist, getVideoTaskResult, getVideoTaskStatus, postProcessVideo } from "@/service/videoService"
import { path2name } from "@/utils/path2name"
import { path2ArrayBuffer } from "@/utils/path2ArrayBuffer"
import gUUID from "@/utils/uuid"
import useTabStore from "@/store/useTabStore"
import type { DetailTreeNodeVO } from "@/models/core/VO/DetailTreeVO"
import type { DetailPO } from "@/models/core/PO/DetailPO"
import type { CourseVO } from "@/models/core/VO/CourseVO"
import { save } from "@tauri-apps/plugin-dialog"
import json2vttStr from "@/utils/json2vttStr"
import JSZip from 'jszip'
import { writeFile } from "@tauri-apps/plugin-fs"

export default function useDetailPanel(tabIndex: Ref<number>) {
    const pm = useProjectManager()
    const tabStore = useTabStore()
    const bus = useBus()
    const router = useRouter()
    
    const detailPanel = ref<HTMLElement>()
    const detailValue = reactive({
        courseName: '',
        tabName: '',
        tabPath: ''
    })
    const tree = reactive<DetailTreeNodeVO>({
        name: "自动解析",
        status: 'processing',
        nodes: [
            {
                name: "字幕",
                status: "pending",
                nodes: [{
                    name: "原文字幕",
                    status: "pending"
                }]
            },
            {
                name: "详情",
                status: "pending",
                nodes: [{
                    name: "内容总结",
                    status: "pending",
                }, {
                    name: "章节大纲",
                    status: "pending"
                }]
            },
            {
                name: "知识整理",
                status: "pending",
                nodes: [{
                    name: "知识图谱",
                    status: "pending",
                }, {
                    name: "PPT",
                    status: "pending",
                }]
            }
        ]
    })

    const knowledgeTree = reactive<DetailTreeNodeVO>({
        name: "已关联的视频",
        status: 'processing',
        nodes: []
    })

    const disconnectDialog = reactive({
        value: false,
        path: ''
    })

    const downloadDialog = reactive({
        value: false,
        items: [
            {name: '字幕', key: 'subtitle', type: 'vtt', completed: false, selected: false},
            {name: '内容总结', key: 'summary', type: 'md', completed: false, selected: false},
            {name: '章节大纲', key: 'syllabus', type: 'md', completed: false, selected: false},
            {name: '知识图谱', key: 'extract', type: 'json', completed: false, selected: false},
            {name: 'PPT', key: 'ppt', type: 'pptx', completed: false, selected: false}
        ]
    })

    let taskId = ''
    const taskPosition = {
        subtitle: [0, 0],
        summary: [1, 0],
        syllabus: [1, 1],
        extract: [2, 0],
        ppt: [2, 1]
    }
    const pathMap = {
        '原文字幕': 'subtitle',
        '内容总结': 'content/summary',
        '章节大纲': 'content/syllabus',
        '知识图谱': 'knowledge/graph',
        'PPT': 'knowledge/ppt'
    }

    let isUnmounted = false

    const common = {
        checkLocalStatus(detail?: DetailPO) {
            if (!detail) return
            console.log(detail)
            Object.entries(taskPosition).forEach(([_key, value]) => {
                const key = _key as keyof DetailPO
                tree.nodes![value[0]].nodes![value[1]].status
                    = detail[key] ? 'completed' : 'pending'
            })
            console.log(tree.nodes)
            
            common.updateTabStore()
            
            downloadDialog.items.forEach(item => {
                const key = item.key as keyof DetailPO
                item.completed = !!detail[key]
            })
        },
        async updateTaskStatus() {
            if (isUnmounted) return
            
            try {
                const res = await getVideoTaskStatus(taskId)
                if (isUnmounted) return
                if (res.code !== 200) 
                    throw new Error('获取任务状态失败')

                const status = res.data.status
                
                for (const [_key, value] of Object.entries(taskPosition)) {
                    const key = _key as keyof DetailPO

                    if (status[key] === 'completed'
                        && tree.nodes![value[0]].nodes![value[1]].status !== 'completed'
                    ) {
                        tree.nodes![value[0]].nodes![value[1]].status = 'completed'
                        
                        const result = await getVideoTaskResult(taskId)
                        const partialDetail: Partial<DetailPO> = {
                            [key]: result.data[key]
                        }
                        await tabStore.saveTabDetail(partialDetail as DetailPO)
                        
                        downloadDialog.items.forEach(item => {
                            if(item.key === key) {
                                item.completed = true
                            }
                        })
                    } else if (status[key] === 'processing'
                        && tree.nodes![value[0]].nodes![value[1]].status === 'pending'
                    ) {
                        tree.nodes![value[0]].nodes![value[1]].status = 'processing'
                    }
                }

                common.updateTabStore()
                
                if (Object.values(status).every(v => v === 'completed')) {
                    tree.status = 'completed'
                    return
                }
                
                if (!isUnmounted) {
                    new Promise(resolve => setTimeout(resolve, 2000))
                        .then(common.updateTaskStatus)
                }
            } catch (error) {
                console.error('更新任务状态失败:', error)
            }
        },
        async updateTabStore() {
            const subtitleStatus = tree.nodes![0].nodes![0].status
            const syllabusStatus = tree.nodes![2].nodes![0].status
            
            tabStore.isCurrentTabVideoSubtitleCompleted = subtitleStatus === 'completed'
            if (syllabusStatus === 'completed') {
                const detail = await tabStore.getTabDetail()
                if (detail && detail.syllabus) {
                    tabStore.currentTabVideoSyllabusEnds.splice(0, tabStore.currentTabVideoSyllabusEnds.length)
                    // console.log(detail)
                    for (const end of detail.syllabus.match(/###(.+)\s/g)!) {
                        tabStore.currentTabVideoSyllabusEnds.push({
                            name: end.replace(/^### /, ''),
                            data: end.match(/\d\d:\d\d/)?.[0].split(':')
                                .map(Number)
                                .reduce((p, v, k) => p + v * (k || 60), 0)!
                                -1
                        });
                    }
                    // console.log(tabStore.currentTabVideoSyllabusEnds)
                }
            }
        },    
        pushTree(course: CourseVO | null) {
            knowledgeTree.nodes?.splice(0, knowledgeTree.nodes!.length,
                ...(course?.project.knowledge.list.map(knowledge => ({
                    name: knowledge.path,
                    status: 'pending',
                })) as DetailTreeNodeVO[] || []
            ))
            console.log(knowledgeTree.nodes)
        }
    }

    pm.getCourse().then(course => {
        detailValue.courseName = course?.name || ''
        common.pushTree(course)
    })
    
    bus.on('tabChanged', async () =>{
        console.log('detailPanel on tabChanged')
        const tab = tabStore.getTab()
        if (tab) {
            detailValue.tabName = tab.name
            detailValue.tabPath = tab.path

            common.checkLocalStatus(await tabStore.getTabDetail())

            nextTick(async () => {
                if (tree.status !== 'completed') {
                    try {
                        let name = path2name(tab.path)
                        const exist = await getVideoExist(name)
                        if (exist.data.exist && exist.data.task_id) {
                            taskId = exist.data.task_id
                            common.updateTaskStatus()
                            return
                        } else {
                            const content = await path2ArrayBuffer(tab.path)
                            const file = new File([content], name || (gUUID() + '.mp4'),
                                { type: 'video/mp4' })
                            const course = await pm.getCourse()
                            if (!course) {
                                throw new Error('课程不存在')
                            }
                            const res = await postProcessVideo(file, course.project.knowledge.id)
                            if (res.code === 200) {
                                taskId = res.data.task_id
    
                                common.updateTaskStatus()
                            } else {
                                throw new Error('上传处理失败：' + res.message)
                            }
                        }
                    } catch (error) {
                        console.error('处理任务过程失败。' + error)
                    }
                }
            })
        } else {
            Object.assign(detailValue, {
                courseName: '',
                tabName: '',
                tabPath: ''
            })
        }
    }, { immediate: true })

    onBeforeUnmount(() => {
        isUnmounted = true
    })

    return {
        detailPanel,

        detailValue,
        tree,
        knowledgeTree,
        disconnectDialog,
        downloadDialog,

        saveCourseName,
        toVideoInfo,
        toVideoInfoSub,
        connectKnowledge,
        disconnectKnowledge,
        openDisconnectDialog,
        openDownloadDialog,
        download,
        toBase
    }

    async function saveCourseName(e: Event) {
        if (!detailValue.courseName?.trim()) {
            bus.emit('message', '课程名称不能为空', 'error')
            return
        }
        if (e.target instanceof HTMLInputElement && e.target === document.activeElement) {
            e.target.blur()
            return
        }
        
        try {
            const course = await pm.getCourse()
            if (course) {
                course.name = detailValue.courseName.trim()
                await pm.updateCourse(course)
                bus.emit('message', '课程名称保存成功')
                // 发送课程名称变更事件，通知其他组件（如顶部栏和最近课程列表）更新
                bus.emit('courseNameChanged', course.id, detailValue.courseName.trim())
            }
        } catch (error) {
            console.error('保存课程名称失败:', error)
            bus.emit('message', '保存课程名称失败', 'error')
        }
    }

    function toVideoInfo() {
        console.log(router.currentRoute)
        router.push(`/work/videoinfo?videoName=${detailValue.tabName}&videoPath=${detailValue.tabPath}${
            taskId ? '&taskId=' + taskId : ''
        }`)
    }

    async function connectKnowledge() {
        // 检查是否已经关联过知识库
        const hasConnected = knowledgeTree.nodes?.some(node => 
            node.name === detailValue.tabPath
        )
        if (hasConnected) {
            bus.emit('message', '该视频已关联知识库')
            return
        }
        bus.emit('showLoading', 'detail', '正在关联知识库')
        try {
            await pm.connectKnowledge(detailValue.tabPath)
            const course = await pm.getCourse()
            const detail = await tabStore.getTabDetail()
            if (!course) {
                throw new Error('课程不存在')
            }
            if (!detail || !detail.subtitle) {
                console.log(detail)
                throw new Error('字幕不存在')
            }
            common.pushTree(course)
            bus.emit('message', '关联知识库成功')
        } catch(error) {
            bus.emit('message', '关联知识库失败', 'error')
            console.error(error)
        } finally {
            bus.emit('closeLoading', 'detail')
        }
    }

    async function disconnectKnowledge() {
        const course = await pm.getCourse()
        if (!course) return
        
        const len = course.project.knowledge.list.length -1
    for (let i = len; i >= 0; i--) {
        const item = course.project.knowledge.list[i]
        if (item.path === disconnectDialog.path) {
            course.project.knowledge.list.splice(i, 1)
            break
        }
    }
    
    try {
        await pm.updateCourse(course)
        common.pushTree(course)
        disconnectDialog.value = false
        bus.emit('message', '解除关联成功')
    } catch (error) {
        console.error('解除关联失败:', error)
        bus.emit('message', '解除关联失败', 'error')
    }
    }

    function openDisconnectDialog(name: string) {
        disconnectDialog.value = true
        disconnectDialog.path = name
    }

    function openDownloadDialog() {
        downloadDialog.value = true
        downloadDialog.items.filter(item => item.completed)
        .forEach(item => item.selected = true)
    }

    function toVideoInfoSub(name: string) {
        console.log('tovideoinfosub')
        router.push(`/work/videoinfo/${
            pathMap[name as keyof typeof pathMap]
        }?videoName=${
            detailValue.tabName
        }&videoPath=${
            detailValue.tabPath
        }${
            taskId ? '&taskId=' + taskId : ''
        }`)
    }

    async function download() {
        const items = downloadDialog.items
            .filter(item => item.selected && item.completed)
        if (!items.length) {
            bus.emit('message', '请选择要下载的文件', 'warning')
            return
        }
        try {
            const filePath = await save({
                filters: [{
                    name: detailValue.tabName,
                    extensions: ['zip']
                }],
                title: '下载到',
                defaultPath: `${detailValue.tabName}.zip`
            })
            if (!filePath)
                return
            const detail = await tabStore.getTabDetail()
            if (!detail)
                throw new Error('未找到详情数据')
            
            const zip = new JSZip()

            for (const item of items) {
                if (item.key === 'subtitle') {
                    // 字幕转vtt
                    const content = json2vttStr(detail.subtitle!)
                    zip.file(`${detailValue.tabName}_字幕.vtt`, content)
                } else if (item.key === 'summary') {
                    // 内容总结转md
                    zip.file(`${detailValue.tabName}_内容总结.md`, detail.summary || '')
                } else if (item.key === 'syllabus') {
                    // 章节大纲转md
                    zip.file(`${detailValue.tabName}_章节大纲.md`, detail.syllabus || '')
                } else if (item.key === 'extract') {
                    // 知识图谱转json
                    zip.file(`${detailValue.tabName}_知识图谱.json`, JSON.stringify(detail.extract, null, 2) || '')
                } else if (item.key === 'ppt') {
                    // PPT为二进制
                    if (detail.ppt) {
                        const pptxUrl = getVideoDownloadPPTUrl(detail.ppt)
                        const pptxArrayBuffer = await fetch(pptxUrl).then(res => res.arrayBuffer())
                        zip.file(`${detailValue.tabName}_PPT.pptx`, pptxArrayBuffer)
                    }
                }
            }

            const zipBlob = await zip.generateAsync({type: 'blob'})
            const arrayBuffer = await zipBlob.arrayBuffer()
            const uint8Array = new Uint8Array(arrayBuffer)
            await writeFile(filePath, uint8Array)
            alert('文件导出成功！')
            
        } catch(e) {
            console.error(e)
            bus.emit('message', '文件导出失败', 'error')
        } finally {
            downloadDialog.value = false
        }
    }

    function toBase(k: number = 1) {
        if (knowledgeTree.nodes && knowledgeTree.nodes.length > 0) {
            tabIndex.value = k
        } else {
            bus.emit('message', '请先关联知识库', 'warning')
        }
    }
}