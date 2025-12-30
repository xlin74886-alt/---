import { useBus } from "./useBus";
import useProjectManager from "./useCourseStore";
import useTimeline from "./useTimelineStore";
import { reactive, ref, watch } from "vue";
import { defineStore } from "pinia";
import { useRoute } from "vue-router";
import type { TabVO } from "@/models/core/VO/WorkProjectVO";
import type { DetailPO } from "@/models/core/PO/DetailPO";
export default defineStore('useTabStore', () => {
    const bus = useBus()
    const pm = useProjectManager()
    const timeline = useTimeline()
    const route = useRoute()

    const videoTabList = reactive<TabVO[]>([])
    const videoTabIndex = ref(-1)
    const isCurrentTabVideoSubtitleCompleted = ref(false)
    const currentTabVideoSyllabusEnds = reactive<{name: string, data: number}[]>([])

    watch(videoTabIndex, (newIndex) => {
        if (newIndex < videoTabList.length) {
            isCurrentTabVideoSubtitleCompleted.value = false
            currentTabVideoSyllabusEnds.splice(0, currentTabVideoSyllabusEnds.length)
            bus.emit('tabChanged', newIndex)
        }
    })

    watch(() => route.path, (value) => {
        console.log(value)
        if (!(value as string).includes('work')) {
            saveTab()
            videoTabList.splice(0, videoTabList.length)
            videoTabIndex.value = -1
            timeline.resetTimeline()
        }
    })

    return {
        videoTabList,
        videoTabIndex,
        isCurrentTabVideoSubtitleCompleted,
        currentTabVideoSyllabusEnds,

        initTabs,
        saveTab,
        loadTab,
        closeTab,
        chooseTab,
        addTab,
        getTab,
        getTabDetail,
        saveTabDetail,
    }

    async function initTabs() {
        const tabList = await pm.getTabList()
        if (tabList.some(tab => tab.using)) {
            videoTabList.splice(0,videoTabList.length,
                ...tabList.filter(tab => tab.using))
            await chooseTab(0, false)
        }
    }

    async function saveTab(k?: number) {
        k = k ?? videoTabIndex.value
        if (videoTabList.length === 0
            || videoTabIndex.value < 0
            || videoTabIndex.value >= videoTabList.length
        ) return
        
        const tab = videoTabList[k]
        console.log('saveTab', k, videoTabList)
        await pm.updateTimeline(tab.path, timeline.getTimelineStorage())
        await pm.updateTabList(videoTabList)
    }

    async function loadTab(tab: TabVO) {
        timeline.releaseResources()
        
        const timelineStorage = await pm.getTimelineStorage(tab.path)
        if (timelineStorage) {
            timeline.resetTimelineFromStorage(timelineStorage)
            if (!timelineStorage.trackList.length) {
                const metaData = await pm.getMetaData(tab.path)
                if (!metaData) throw new Error('metaData is undefined in loadTab')
                timeline.insertTrack(0)
                await timeline.addClipToTrack(metaData, 0, 0)
            }
        } else {
            timeline.resetTimeline()
        }
    }

    async function closeTab(k: number, setLinePanel: Function) {
        if (k < 0 || k >= videoTabList.length) return
        
        if (k === videoTabIndex.value) {
            timeline.releaseResources()
        }

        const closedTab = videoTabList[k]
        closedTab.using = false
        await saveTab(k)
        videoTabList.splice(k, 1)

        if (videoTabList.length) {
            if (videoTabIndex.value === k) {
                // the closed tab is the current tab

                await chooseTab(k - 1, false)
            } else if (k < videoTabIndex.value) {
                // the closed tab is before the current tab

                videoTabIndex.value -= 1
            }
        } else {
            // there is no tab, clean timeline
            videoTabIndex.value = -1
            timeline.releaseResources()
            setLinePanel(false)
        }
    }

    async function chooseTab(k: number, needSave = true) {
        if (k >= videoTabList.length
            || videoTabIndex.value === k
        ) return

        if (needSave) {
            await saveTab()
        }
        bus.emit('resetPlayer')
        videoTabIndex.value = k
        if (k > -1) {
            await loadTab(videoTabList[k])
        }
    }

    async function addTab(path: string) {
        if (!path) return

        const metaData = await pm.getMetaData(path)
        if (!metaData) return
        
        const existingTabIndex = videoTabList.findIndex(v => v.path === path)
        if (existingTabIndex !== -1) {
            await chooseTab(existingTabIndex)
            return
        } else {
            const existingTab = (await pm.getTabList()).find(v => v.path === path)
            if (existingTab) {
                existingTab.using = true
                videoTabList.push(existingTab)
                await chooseTab(videoTabList.length - 1)
                return
            }
        }
        const newTab: TabVO = {
            name: metaData.name,
            path: path,
            using: true,
        }
        videoTabList.push(newTab)
        await chooseTab(videoTabList.length - 1)
    }

    function getTab() {
        if (videoTabIndex.value < 0 || videoTabIndex.value >= videoTabList.length) {
            return undefined
        }
        console.log(videoTabIndex.value, videoTabList)
        return videoTabList[videoTabIndex.value]
    }

    async function getTabDetail() {
        const tab = getTab()
        if (!tab) return
        return await pm.getDetailStorage(tab.path)
    }

    async function saveTabDetail(detail: DetailPO) {
        const tab = getTab()
        if (!tab) return

        const detailStorage = await getTabDetail()
        if (!detailStorage) return
        Object.assign(detailStorage, detail)
        await pm.updateDetail(tab.path, detailStorage)
    }
})