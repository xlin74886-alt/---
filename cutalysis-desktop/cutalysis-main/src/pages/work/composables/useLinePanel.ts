import Clip from "@/models/core/Entity/ClipEntity"
import { useBus } from "@/store/useBus"
import useTimeline from "@/store/useTimelineStore"
import { computed, onMounted, ref } from "vue"
import TimelineUtils from "@/utils/TimelineUtils"
import useClipController from "./useClipController"
import { save } from '@tauri-apps/plugin-dialog';
import useTabStore from "@/store/useTabStore"
import { invoke } from "@tauri-apps/api/core"
import useCourseStore from "@/store/useCourseStore"
import { listen } from "@tauri-apps/api/event"
import { resolve } from "@tauri-apps/api/path"

export default function useLinePanel() {
    // store and hooks
    const bus = useBus()
    const { trackList, getTimelineStorage, ...timeline } = useTimeline()
    const clipController = useClipController()
    const tabStore = useTabStore()
    const courseStore = useCourseStore()

    // native value
    let isMouseDown = false
    let graduation = 1
    let currentTime = 0 
    const common = {
        formatTime(seconds: number, show: boolean = false) {    
            return TimelineUtils.formatTime(seconds, show, zoomLevel.value);
        },
        updateIndexPosition(time: number) {
            const [sec, px] = TimelineUtils.updateIndexPosition(time, baseUnit.value)
            indexStr.value = common.formatTime(sec, true)
            lineIndex.value?.style.setProperty('transform',
                `translateX(${px}px)`
            )
        },
        updateZoomLevel(n: number) {
            zoomLevel.value = n;
            baseUnit.value = TimelineUtils.calculateBaseUnit(n)
            graduation = TimelineUtils.calculateGraduation(n)
            graduationUnit.value = TimelineUtils.calculateGraduationUnit(baseUnit.value, graduation)
            const [mins, secsStr] = indexStr.value.split(':');
            const time = parseInt(mins) * 60 + parseFloat(secsStr);
            common.updateIndexPosition(time);
        }
    }
    
    // vue value
    const zoomLevel = ref(1)
    const baseUnit = ref(16)
    const graduationUnit = ref(16)
    const indexStr = ref('00:00')

    // dom ref
    const linePanel = ref<HTMLElement>()
    const lineIndex = ref<HTMLElement>()

    // computed
    const ticks = computed(() => {
        return TimelineUtils.calculateTicks(graduation, baseUnit.value, common.formatTime);
    })

    const maxDuration = computed(() => {
        return trackList.reduce((max, v) => Math.max(max, v.timelineEnd), 0)
    })

    // 获取缩略图函数，使用clip控制器
    const getClipThumbnails = computed(() => {
        return (clip: Clip) => {
            return clipController.getClipThumbnails(clip, baseUnit.value);
        }
    })

    // life loop
    onMounted(() => {
        // 设置时间同步监听
        bus.on('syncTime', (time) => {
            if (time === currentTime) return;
            if (time > -1) {
                common.updateIndexPosition(time)
            }
        })
        
        // 设置clip事件监听，传递更新时间和指针的函数
        clipController.setupClipEvents(
            (time) => { currentTime = time }, 
            common.updateIndexPosition,
            baseUnit
        )
    })

    return {
        linePanel,
        lineIndex,

        zoomLevel,
        baseUnit,
        graduationUnit,
        ticks,
        indexStr,
        focusClip: clipController.focusClip,
        trackList,
        timeline,
        getClipThumbnails,

        onLineMouseDown,
        onLineMouseUp,
        onLineMouseMove,
        onLineMouseLeave,
        onLineMouseScroll,
        onLineWheel,
        onLineZoomInput,
        onCLipClick: clipController.onClipClick,
        onSplitClick: () => clipController.onSplitClick(currentTime),
        onDeleteClick: clipController.onDeleteClick,
        onTimelineContentDrop: (e: DragEvent) => clipController.onTimelineContentDrop(e, baseUnit.value),
        onTrackDrop: (e: DragEvent, trackId: string) => clipController.onTrackDrop(e, trackId, currentTime),
        onExportClick,
    }

    function onLineMouseDown(e: MouseEvent) {
        if ((e.target as HTMLElement).closest('.clip')) return;
        isMouseDown = true;
        const p = lineIndex.value!.parentElement!;
        const rect = p.getBoundingClientRect()!;
        const rawPixel = e.clientX - rect.x + p.scrollLeft;
        const pixelsPerSecond = TimelineUtils.getPixelsPerSecond(baseUnit.value);
        const time = Math.min(maxDuration.value, rawPixel / pixelsPerSecond)
        
        if (time === currentTime) return;
        bus.emit('syncTime', currentTime = time)
        common.updateIndexPosition(time);
    }

    function onLineMouseUp() {
        isMouseDown = false
    }

    function onLineMouseMove(e: MouseEvent) {
        if (isMouseDown) {
            onLineMouseDown(e)
        }
    }

    function onLineMouseLeave(e: MouseEvent) {
        isMouseDown = false
    }

    function onLineMouseScroll() {
        const p = lineIndex.value!.parentElement!
        lineIndex.value?.style.setProperty('top',
            `${p.scrollTop}px`
        )
    }

    function onLineWheel(e: WheelEvent) {
        if (!e.ctrlKey) return
        e.preventDefault()
        const delta = Math.sign(-e.deltaY) * 1.25
        const value = Math.min(Math.max(zoomLevel.value + delta, 0.5), 30)
        common.updateZoomLevel(value)
    }

    function onLineZoomInput(e: Event) {
        common.updateZoomLevel(Number((e.target as HTMLInputElement).value))
    }

    async function onExportClick() {
        try {
            const outputPath = await save({
                defaultPath: `${tabStore.getTab()?.name.split('.')[0].concat('_export')
                    ?? '导出视频'}.mp4`,
                filters: [{
                    name: '导出视频',
                    extensions: ['mp4']
                }]
            })
            
            if (!outputPath) return
            const timeline = getTimelineStorage()
            const mainMeta = await courseStore.getMetaData(tabStore.getTab()!.path)
            console.log('start export', timeline, mainMeta)
            invoke('export_video', { 
                timeline: timeline,
                mainMeta,
                outputPath
            })
            bus.emit('showLoading', 'app', '正在导出视频')

            new Promise<void>(async (resolve) => {
                const unlisten = await listen<string>('export_progress', (res) => {
                    if (res.payload === 'success') {
                        bus.emit('message', '视频导出成功', 'success')
                    } else {
                        bus.emit('message', '视频导出失败', 'error')
                    }
                    unlisten()
                    resolve()
                })
            }).finally(() => {
                bus.emit('closeLoading', 'app')
            })
            
        } catch (error) {
            console.error('保存字幕失败', error)
            bus.emit('message', '导出视频失败', 'error')
        }
    }
}