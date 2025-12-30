import { useBus } from "@/store/useBus";
import useTimeline from "@/store/useTimelineStore";
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch, type Reactive, type Ref } from "vue";
import useTabStore from "@/store/useTabStore";
import { useRoute, useRouter } from "vue-router";
import type { TabVO } from "@/models/core/VO/WorkProjectVO";

export default function useVideoPanel(setLinePanel: Function) {
    // hooks and store
    const bus = useBus()
    const timeline = useTimeline()
    const tabStore = useTabStore()
    const router = useRouter()
    const route = useRoute()

    // dom ref
    const videoTabWrapper = ref<HTMLElement>()
    const blank = ref<HTMLElement>()
    
    // native value
    let ro: ResizeObserver| null = null
    
    // vue value
    const isTabScroll = ref(false)
    const isShowVideoOverlay = ref(false)
    const tabWrapperSize = reactive({ w: 0, h: 0 })

    function updateTabScroll() {
        nextTick(() => {
            isTabScroll.value = !blank.value?.offsetWidth
        })
    }

    const videoTabIndex = computed(() => tabStore.videoTabIndex)
    
    watch(() => tabStore.videoTabList, () => {
        nextTick(() => {
            updateTabScroll()
        })
    })
    
    // 监听标签切换事件
    bus.on('tabChanged', () => {
        // 强制更新视图
        nextTick(() => {
            updateTabScroll()
        })
    })
    
    // life loop
    onMounted(async () => {
        await tabStore.initTabs()

        updateTabScroll()
        ro = new ResizeObserver((entries) => {
            const rect = entries[0].contentRect
            tabWrapperSize.w = rect.width
            tabWrapperSize.h = rect.height
            updateTabScroll()
        })
        ro.observe(videoTabWrapper.value!)
    })

    onUnmounted(async () => {
        try {
            await tabStore.saveTab()
            timeline.releaseResources()
        } catch (error) {
            console.error('组件卸载时清理失败:', error)
        }
        if (ro && videoTabWrapper.value) {
            ro?.unobserve(videoTabWrapper.value)
        }
        ro?.disconnect()
        ro = null
    })

    bus.on('controlVideoOverlay', (show) => {
        isShowVideoOverlay.value = show
    })

    bus.on('positioningVideoTime', async (path: string, time: number) => {
        const tab = tabStore.videoTabList.find(t => t.path === path)
        if (tab?.using) {
            const index = tabStore.videoTabList.findIndex(t => t.path === path)
            await chooseTab(index)
        } else {
            await tabStore.addTab(path)
            await tabStore.saveTab()
        }
        bus.emit('syncTime', time, true)
    })

    return {
        videoTabWrapper,
        blank,

        tabWrapperSize,
        videoTabList: (tabStore.videoTabList as Reactive<TabVO[]>),
        videoTabIndex: videoTabIndex,
        isTabScroll,
        isShowVideoOverlay,

        closeTab,
        chooseTab,
        onVideoDropImp,
    }

    async function closeTab(k: number) {
        bus.emit('showLoading', 'app', '关闭标签页')
        try {
            await tabStore.closeTab(k, setLinePanel)
        } catch (error) {
            console.error('关闭标签页失败:', error)
        } finally {
            bus.emit('closeLoading', 'app')
        }
    }

    async function chooseTab(k: number) {
        bus.emit('showLoading', 'app', '切换标签页')

        try {
            router.replace('/work')
            await tabStore.chooseTab(k)
        } catch (error) {
            console.error('切换标签页失败:', error)
        } finally {
            bus.emit('closeLoading', 'app')
        }
    }

    async function onVideoDropImp(e: DragEvent) {
        bus.emit('showLoading', 'app', '添加视频')
        try {
            const path = e.dataTransfer?.getData('text')
            if (!path) return
            
            await tabStore.addTab(path)
            await tabStore.saveTab()
        } catch (error) {
            console.error('添加视频失败:', error)
        } finally {
            bus.emit('closeLoading', 'app')
        }
    }
}