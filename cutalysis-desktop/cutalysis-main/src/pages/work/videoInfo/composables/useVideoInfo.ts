import { useRoute } from "vue-router"
import { onMounted, reactive, useTemplateRef } from "vue"
import useCheckDetailData from "./useCheckDetailData"
import { getVideoSummary, getVideoSyllabus } from "@/service/videoService"
import MarkdownIt from "markdown-it"
import { useBus } from "@/store/useBus"

export default function useVideoInfo() {
    const route = useRoute()
    const bus = useBus()
    const { checkDetailData: checkSummaryData } = useCheckDetailData('summary', 'summary', getVideoSummary)
    const { checkDetailData: checkSyllabusData } = useCheckDetailData('syllabus', 'syllabus', getVideoSyllabus)

    const title = useTemplateRef<HTMLDivElement>('title')

    const tabState = reactive({
        tabIndex: 0,
        isTabsCollapsed: true,
        isTabsSelectorOpen: false,
    })
    const summary = reactive({
        value: '',
        isOpen: true
    })
    const syllabus = reactive({
        value: '',
        isOpen: true
    })

    const md = new MarkdownIt()
    let observer: ResizeObserver

    const { videoName } = route.query
    const tabList = ['详情', '字幕列表', '知识整理', '课件']

    checkSummaryData().then(res => {
        if (res) {
            console.log(res)
            summary.value = md.render(res)
        }
    })
    checkSyllabusData().then(res => {
        if (res) {
            const replaced = res
                .replace(/章节内容\n/g, '')
                .replace(/(\d\d:\d\d)/g, (match) => {
                    const sec = match.split(':')
                        .map(Number)
                        .reduce((p, v, k) => p + v * (k || 60), 0)
                        -1
                    const str = `${Math.floor(sec/60).toFixed(0).padStart(2, '0')}:${(sec%60).toString().padStart(2, '0')}`
                    return `[${str}](#syllabus${str})`
                })
            console.log(replaced)
            syllabus.value = md.render(replaced)
        }
    })

    onMounted(() => {
        observer = new ResizeObserver((entries) => {
            const entry = entries[0]
            const width = entry.contentRect.width
            tabState.isTabsCollapsed = width < 400
            tabState.isTabsSelectorOpen = false
        })
        observer.observe(title.value!)
    })
    
    return {
        title,
        summary,
        syllabus,

        videoName,
        tabList,
        tabState,

        chooseTab,
        onSyllabusClick,
    }

    function chooseTab(index: number) {
        tabState.tabIndex = index
        tabState.isTabsSelectorOpen = false
    }

    function onSyllabusClick(e: Event) {
        if ((e.target as HTMLElement).tagName === 'A') {
            const a = e.target as HTMLAreaElement
            e.preventDefault()
            const hash = a.getAttribute('href')?.substring(9)
            if (hash) {
                console.log('点击了时间锚点:', hash)
                bus.emit('syncTime', hash.split(':')
                    .map(Number)
                    .reduce((p, v, k) => p + v * (k || 60), 0)
                )
            }
        }
    }
}