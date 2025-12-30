import Clip from "@/models/core/Entity/ClipEntity"
import { useBus } from "@/store/useBus"
import useProjectManager from "@/store/useCourseStore"
import useTimeline from "@/store/useTimelineStore"
import { ref, type Ref } from "vue"
import TimelineUtils from "@/utils/TimelineUtils"

export default function useClipController() {
    // store and hooks
    const { getMetaData } = useProjectManager()
    const bus = useBus()
    const { trackList, thumbnail, ...timeline } = useTimeline()
    
    // native value
    let draggingGapIndex = -1
    let isValidPosition = true
    const common = {
        /**
         * 检查拖拽时剪辑片段位置的有效性
         */
        checkClipDragPosition(e: DragEvent, baseUnit: Ref<number>, updateCurrentTime: (time: number) => void, updatePointer: (time: number) => void) {
            const timelineContent = document.querySelector('.timeline-content')!
            const contentRect = timelineContent.getBoundingClientRect()
            const mouseX = e.clientX - contentRect.left + timelineContent.scrollLeft
            const mouseOffsetX = parseInt(e.dataTransfer?.getData('offsetX') || '0')
            const pixelsPerSecond = TimelineUtils.getPixelsPerSecond(baseUnit.value)
            const time = Math.max(0, (mouseX - mouseOffsetX) / pixelsPerSecond)

            // 检查是否会发生重叠
            if (focusClip.value) {
                // 获取当前悬停的元素
                let isOnTrack = false
                let currentTrack = null

                // 从事件目标开始向上查找track元素
                const elementFromPoint = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement
                if (elementFromPoint) {
                    const trackElement = elementFromPoint.closest('.track')
                    if (trackElement) {
                        isOnTrack = true
                        const trackId = trackElement.getAttribute('data-track-id')
                        currentTrack = trackList.find(t => t.id === trackId)
                    }
                }

                if (isOnTrack && currentTrack) {
                    // 如果悬停在轨道上，检查该轨道的重叠情况
                    const clipDuration = focusClip.value.outPoint - focusClip.value.inPoint
                    const newClipStart = time
                    const newClipEnd = time + clipDuration

                    // 检查是否与轨道中的其他clip重叠
                    const hasOverlap = currentTrack.clips.some(clip => {
                        // 跳过当前正在拖动的clip
                        if (clip.id === focusClip.value?.id) return false
                        
                        // 检查时间范围是否重叠
                        const isOverlapping = newClipEnd > clip.timelineStart && newClipStart < clip.getTimelineEnd()
                        return isOverlapping
                    })

                    isValidPosition = !hasOverlap
                } else {
                    // 如果不是在轨道上（比如在gap上或空白区域），则位置有效
                    isValidPosition = true
                }

                // 更新指针位置
                if (isValidPosition) {
                    updateCurrentTime(time)
                    updatePointer(time)
                }
            } else {
                // 对于tmedia的拖动，始终更新指针
                updateCurrentTime(time)
                updatePointer(time)
            }
        },

        onGapHighlight(index: number) {
            draggingGapIndex = index
        },

        clearDragState() {
            focusClip.value = null
            draggingGapIndex = -1
        }
    }

    // vue value
    const focusClip = ref<Clip|null>(null)
    
    return {
        focusClip,

        getClipThumbnails,
        onClipClick,
        onSplitClick,
        onDeleteClick,
        onTrackDrop,
        onTimelineContentDrop,
        setupClipEvents
    }

    function getClipThumbnails(clip: Clip, baseUnit: number) {
        const thumbnails = thumbnail.get(clip.metaData.path) || [];
        if (thumbnails.length === 0) return [];
    
        const pixelsPerSecond = TimelineUtils.getPixelsPerSecond(baseUnit);
        const width = 51.2 * clip.metaData.aspect; // px
        const interval = width / pixelsPerSecond; // s
       
        const res = [];
        for (let t = 0; t < clip.outPoint - clip.inPoint + 1; t += interval) {
            const point = Math.floor((clip.inPoint + t));
            if (thumbnails[point]) {
                res.push(thumbnails[point]);
            }
        }
        res.push(thumbnails[thumbnails.length - 1])
        return res;
    }
    
    function onClipClick(clip: Clip) {
        focusClip.value = clip
    }
    
    function onSplitClick(currentTime: number) {
        if (focusClip.value) {
            timeline.splitClipOnTrack(focusClip.value, currentTime)
        }
    }
    
    async function onDeleteClick() {
        if (focusClip.value) {
            await timeline.deleteClipOnTrack(focusClip.value)
            focusClip.value = null
        }
    }
    
    async function onTrackDrop(e: DragEvent, trackId: string, currentTime: number) {
        e.preventDefault()
        const data = e.dataTransfer?.getData('text')
        if (!data) return

        // 检查是否是从tmedia拖放
        const isFromTmedia = e.dataTransfer?.types.includes('tmedia')
        const isFromClip = e.dataTransfer?.types.includes('clip')

        if (isFromTmedia) {
            // 处理tmedia的拖放
            try {
                const metaData = await getMetaData(data)
                if (metaData) {
                    const track = trackList.find(t => t.id === trackId)
                    if (track) {
                        await timeline.addClipToTrack(metaData, currentTime, track.z)
                        bus.emit('dropCompleted')
                    }
                }
            } catch (error) {
                console.error('Failed to create clip:', error)
            }
        } else if (isFromClip && focusClip.value) {
            // 处理clip的拖放
            try {
                const track = trackList.find(t => t.id === trackId)
                if (track) {
                    // 检查当前时间点是否有效
                    const clipDuration = focusClip.value.outPoint - focusClip.value.inPoint
                    const newClipStart = currentTime
                    const newClipEnd = currentTime + clipDuration

                    // 检查是否与轨道中的其他clip重叠
                    const hasOverlap = track.clips.some(clip => {
                        // 跳过当前正在拖动的clip
                        if (clip.id === focusClip.value?.id) return false
                        
                        // 检查时间范围是否重叠
                        return newClipEnd > clip.timelineStart && newClipStart < clip.getTimelineEnd()
                    })

                    if (!hasOverlap) {
                        // 位置有效，执行移动
                        await timeline.moveClipToTrack(focusClip.value, trackId, currentTime)
                    }
                    // 无论是否移动，都重置状态
                    focusClip.value = null
                    draggingGapIndex = -1
                    bus.emit('dropCompleted')
                }
            } catch (error) {
                console.error('Failed to move clip:', error)
                focusClip.value = null
                draggingGapIndex = -1
            }
        }
    }
    
    async function onTimelineContentDrop(e: DragEvent, baseUnit: number) {
        e.preventDefault()
        if (!focusClip.value || draggingGapIndex < 0) return

        const timelineContent = document.querySelector('.timeline-content')!
        const contentRect = timelineContent.getBoundingClientRect()
        const mouseX = e.clientX - contentRect.left + timelineContent.scrollLeft
        const mouseOffsetX = parseInt(e.dataTransfer?.getData('offsetX') || '0')
        const pixelsPerSecond = TimelineUtils.getPixelsPerSecond(baseUnit);
        const targetTime = Math.max(0, (mouseX - mouseOffsetX) / pixelsPerSecond)

        try {
            // 在gap位置插入新轨道
            const newTrack = timeline.insertTrack(draggingGapIndex)
            // 移动clip到新轨道
            await timeline.moveClipToTrack(focusClip.value!, newTrack.id, targetTime)
            // 重置状态
            focusClip.value = null
            draggingGapIndex = -1
            // 通知拖拽完成
            bus.emit('dropCompleted')
        } catch (error) {
            console.error('Failed to insert track or move clip:', error)
            focusClip.value = null
            draggingGapIndex = -1
        }
    }

     function setupClipEvents(updateTime: (time: number) => void, updatePointer: (time: number) => void, baseUnit: Ref<number>) {
        bus.on('clipDragStart', (id: string) => {
            const clip = trackList.flatMap(v => v.clips).find(v => v.id === id)
            if (clip) {
                focusClip.value = clip
            }
        })

        bus.on('clipDragOver', (e: DragEvent) => {
            common.checkClipDragPosition(e, baseUnit, updateTime, updatePointer)
        })

        bus.on('gapHighlight', common.onGapHighlight)

        bus.on('clipDragEnd', common.clearDragState)

        bus.on('deleteMedia', common.clearDragState)

        bus.on('globalClick', (id) => {
            if (id === 'cancelClick') {
                if (focusClip.value) {
                    Object.assign(focusClip.value, {tid: '', cid: ''})
                }
            }
        })
    }
}