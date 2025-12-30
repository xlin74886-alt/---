import { useBus } from "@/store/useBus"
import { reactive, useTemplateRef } from "vue"

export default function useResizePanel() {
    const bus = useBus()

    const videoPanel = useTemplateRef<HTMLElement>('videoPanel')
    const filePanel = useTemplateRef<HTMLElement>('filePanel')
    const linePanel = useTemplateRef<HTMLElement>('linePanel')
    const detailPanel = useTemplateRef<HTMLElement>('detailPanel')

    const state = reactive({
        isOpenFilePanel: true,
        isOpenLinePanel: false,
    })

    const common = {
        fileLineCombinations() {
            const bits = (+state.isOpenFilePanel << 1) | (+state.isOpenLinePanel)
            videoPanel.value?.style.setProperty('flex-shrink', 'unset')
            videoPanel.value?.style.setProperty('height', 'unset')
            videoPanel.value?.style.setProperty('max-height', 'unset')

            if (state.isOpenFilePanel && state.isOpenLinePanel) {
                videoPanel.value?.style.setProperty('flex-shrink', '0')
                videoPanel.value?.style.setProperty('max-height', `${window.innerHeight - 32 - 200 - 142}px`)
            } else {
                videoPanel.value?.style.setProperty('height', '100%')
            }
        }
    }

    return {
        videoPanel,
        filePanel,
        linePanel,
        detailPanel,

        state,

        resizeVideoPanel,
        resizeDetailPanel,
        resizeLinePanel,
        setFilePanel,
        setLinePanel,
    }

    
    function resizeVideoPanel(e: MouseEvent) {
        videoPanel.value?.style.setProperty('height', e.clientY - 32+ 'px')
    }

    function resizeDetailPanel(e: MouseEvent) {
        detailPanel.value?.style.setProperty('width', window.innerWidth - e.clientX + 'px')
    }

    function resizeLinePanel(e: MouseEvent) {
        linePanel.value?.style.setProperty('height', window.innerHeight - e.clientY + 'px')
    }

    function setFilePanel(b: boolean) {
        state.isOpenFilePanel = b
        common.fileLineCombinations()
    }

    function setLinePanel(b: boolean) {
        state.isOpenLinePanel = b
        bus.emit('setLinePanel', b)
        console.log('bus emit setLinePanel', b, bus.has('setLinePanel'), bus.last('setLinePanel')[0])
        common.fileLineCombinations()
    }
}