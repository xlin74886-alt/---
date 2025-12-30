import type { DragId } from "@/models/common/Ids";
import { useBus } from "@/store/useBus";
import { ref } from "vue";

function clearAllGapHighlight(){
    document.querySelectorAll('.track-gap').forEach(gap => {
        (gap as HTMLElement).style.backgroundColor = 'transparent'
    })
}

export type DragEventType = 'start' | 'over' | 'enter' | 'end' | 'leave'

export type DragEventHandlers =
    Partial<Record<DragId,
        Partial<Record<DragEventType,
        (e: DragEvent, el: HTMLElement) => void>>
    >>

export default function useDrag() {

    const isFileDrag = ref(false)
    const clone = ref<HTMLElement|null>(null)
    const bus = useBus()
    let nowDragging: DragId = ''
    let mouseOffsetX = 0
    let mouseOffsetY = 0
    let isDropping = false

    const dragEvents: DragEventHandlers = {
        tmedia: {
            start: () => {
                isFileDrag.value = true
                isDropping = false
            },
            enter: (e, el) => {
                if (el.closest(".impdel")){
                    clone.value?.style.setProperty('filter', 'drop-shadow(0 0 10px red)')
                    clone.value?.classList.add('scale-50')
                } else {
                    clone.value?.style.setProperty('filter', '')
                    clone.value?.classList.remove('scale-50')
                }
        
                if (el.closest(".videoPanel")) {
                    bus.emit('controlVideoOverlay', true)
                } else {
                    bus.emit('controlVideoOverlay', false)
                }
            },
            over: (e, el) => {
                if (el.closest('.timeline-content')){
                    bus.emit('clipDragOver', e)
                }
            },
            end: (e: DragEvent) => { 
                if (!isDropping) {
                    isFileDrag.value = false
                    bus.emit('deleteMedia')
                    bus.emit('controlVideoOverlay', false)
                    cleanupDrag()
                }
            }
        },
        clip: {
            start: (e, el) => {
                bus.emit('clipDragStart', el.getAttribute('id')!)
                isDropping = false
            },
            enter: (e, el) => {
                if (el.closest('.track')){
                    clearAllGapHighlight()
                }
            },
            over: (e, el) => {
                if (el.closest('.timeline-content')){
                    bus.emit('clipDragOver', e)
                }
            },
            leave: (e, el) => {
                if (el.closest('.track')){
                    clearAllGapHighlight()

                    const mouseY = e.clientY
                    const timelineContent = document.querySelector('.timeline-content')!
                    const contentRect = timelineContent.getBoundingClientRect()
                    const contentScrollY = timelineContent.scrollTop
                    const trackHeight = 64

                    const relativeY = mouseY - contentRect.top - 44 + contentScrollY
                    const gapIndex = Math.floor(relativeY / trackHeight)

                    const gaps = document.querySelectorAll('.track-gap') as NodeListOf<HTMLElement>
                    gaps.forEach(gap => {
                        const index = parseInt(gap.getAttribute('data') || '-1')
                        if (index === gapIndex) {
                            gap.style.backgroundColor = 'var(--color-gray-500)'
                            bus.emit('gapHighlight', gapIndex)
                        }
                    })
                }
            },
            end: (e, el) => {
                if (!isDropping) {
                    clearAllGapHighlight()
                    bus.emit('clipDragEnd')
                    cleanupDrag()
                }
            }
        }
    }

    // 添加drop完成的事件监听
    bus.on('dropCompleted', () => {
        isDropping = true
        clearAllGapHighlight()
        if (nowDragging === 'clip') {
            bus.emit('clipDragEnd')
        } else if (nowDragging === 'tmedia') {
            isFileDrag.value = false
            bus.emit('deleteMedia')
            bus.emit('controlVideoOverlay', false)
        }
        cleanupDrag()
    })

    function checkEvent(type: DragEventType, e: DragEvent, el: HTMLElement) {
        for (const did in dragEvents) {
            const id = did as DragId
            if(nowDragging === id && dragEvents[id]![type]){
                dragEvents[id]![type](e, el)
                break
            }
        }
    }

    function cleanupDrag() {
        if (clone.value) {
            clone.value.remove()
            clone.value = null
        }
        nowDragging = ''
        isDropping = false
    }

    return {
        dragStart,
        dragOver,
        dragEnter,
        dragLeave,
        dragEnd,
        isFileDrag
    }

    function dragStart(e: DragEvent){
        const dom = e.target! as HTMLElement
        console.log('dragStart', dom)
        nowDragging = ''
        for (const did in dragEvents) {
            const id = did as DragId
            if(dom.classList.contains(id)){
                nowDragging = id
                if (dragEvents[id]!['start'])
                    dragEvents[id]!['start'](e, dom)
                break
            }
        }
        if(nowDragging === '') {
            e.preventDefault()
            return;
        }
        const rect = dom.getBoundingClientRect()
        mouseOffsetX = e.clientX - rect.left
        mouseOffsetY = e.clientY - rect.top
        // clean native img
        const img = new Image();
        img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' %3E%3Cpath /%3E%3C/svg%3E";
        e.dataTransfer!.setDragImage(img, 0, 0);
        // create clone
        clone.value = dom.cloneNode(true) as HTMLElement;
        clone.value.className = 'fixed z-30 pointer-events-none transition-transform rounded-md'
        clone.value.style.setProperty('left', (e.pageX - mouseOffsetX) + "px")
        clone.value.style.setProperty('top', (e.pageY - mouseOffsetY) + "px")
        clone.value.style.setProperty('width', dom.offsetWidth + 'px')
        clone.value.style.setProperty('height', dom.offsetHeight + 'px')
        document.body.appendChild(clone.value);
        
        e.dataTransfer!.effectAllowed = "copy"
        e.dataTransfer!.dropEffect = "copy"
        e.dataTransfer!.setData("text", dom.getAttribute("data")!)
        e.dataTransfer!.setData("offsetX", mouseOffsetX.toString())
        // 设置拖拽类型
        if (nowDragging === 'tmedia') {
            e.dataTransfer!.setData("tmedia", "true")
        } else if (nowDragging === 'clip') {
            clone.value.classList.add('bg-gray-600')
            clone.value.classList.add('border-[0.15rem]')
            e.dataTransfer!.setData("clip", "true")
        }
    }

    function dragOver(e: DragEvent){
        e.preventDefault()
        clone.value?.style.setProperty('left', (e.pageX - mouseOffsetX) + "px")
        clone.value?.style.setProperty('top', (e.pageY - mouseOffsetY) + "px")
        
        // 创建新的DragEvent，确保包含正确的dataTransfer数据
        const dt = new DataTransfer()
        dt.setData('offsetX', mouseOffsetX.toString())
        const dragEvent = new DragEvent('dragover', {
            clientX: e.clientX,
            clientY: e.clientY,
            dataTransfer: dt
        })
        checkEvent('over', dragEvent, e.target as HTMLElement)
    }

    function dragEnter(e: DragEvent){//拖拽首次经过
        e.preventDefault()
        const dom = e.target as HTMLElement
        checkEvent('enter', e, dom)
    }

    function dragLeave(e: DragEvent){
        e.preventDefault()
        const dom = e.target as HTMLElement
        checkEvent('leave', e, dom)
    }

    function dragEnd(e: DragEvent){
        e.preventDefault()
        const dom = e.target as HTMLElement
        checkEvent('end', e, dom)
    }
}