<script lang="ts">
import useResizePanel from './composables/useResizePanel'
import useDrag from './composables/useDrag'
import FilePanel from '@/pages/work/filePanel.vue'
import VideoPanel from '@/pages/work/videoPanel.vue'
import LinePanel from '@/pages/work/linePanel.vue'
import DetailPanel from '@/pages/work/detailPanel.vue'

export default {
    setup() {

        return {
            ...useResizePanel(),
            ...useDrag(),
        }
    },
    components: {
        FilePanel,
        VideoPanel,
        LinePanel,
        DetailPanel,
    }
}
</script>

<template>
    <div @contextmenu.prevent class="max-w-full h-full flex overflow-hidden relative
      bg-gradient-to-br from-gray-900 from-30% via-gray-800 via-70% to-gray-900 bg-gray-950
    " ref="wrapper"
        @dragstart="dragStart"
        @dragover="dragOver"
        @dragenter="dragEnter"
        @dragleave="dragLeave"
        @dragend="dragEnd"
    >
        <div class="flex flex-col flex-1 overflow-hidden">
            <div class="h-full flex overflow-hidden relative" ref="videoPanel">
                <VideoPanel
                    :isOpenLinePanel="state.isOpenLinePanel"
                    :isOpenFilePanel="state.isOpenFilePanel"
                    :setLinePanel="setLinePanel"
                    :setFilePanel="setFilePanel"
                />
            </div>
            <div v-if="state.isOpenFilePanel" class="flex flex-col flex-1 relative" ref="filePanel">
                <t-resize
                    @move="resizeVideoPanel"
                    position="top"
                />
                <FilePanel
                    :isOpenFilePanel="state.isOpenFilePanel"
                    :setFilePanel="setFilePanel"
                    :setLinePanel="setLinePanel"
                    :isFileDrag="isFileDrag"
                />
            </div>
            <div v-if="state.isOpenLinePanel" class="flex relative w-full min-h-50" ref="linePanel">
                <t-resize
                    @move="resizeLinePanel"
                    position="top"
                />
                <LinePanel />
            </div>
        </div>
        <div ref="detailPanel" class="relative min-w-70 w-[40%] shrink-0">
            <t-resize
                @move="resizeDetailPanel"
                position="left"
            />
            <DetailPanel/>
        </div>
    </div>
</template>

<style scoped>
</style>