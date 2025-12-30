<script lang="ts">
import Loading from '@/views/Loading.vue';
import useLinePanel from './composables/useLinePanel';
import deleteIcon from '@/assets/icons/home/delete.svg';

export default {
    setup() {
        const modules = import.meta.glob(`@/assets/icons/line/*.svg`, { 
            eager: true,
            import: 'default' 
        })
            
        const svgs = Object
            .entries(modules as Record<string, string>)
            .reduce((acc, [path, module]) => {
                const name = path.split('/').pop()!.replace('.svg', '')
                acc[name] = module
                return acc
            }, {} as Record<string, string>)
        return {
            ...useLinePanel(),
            svgs,
            deleteIcon,
        }
    },
    components: {
        Loading,
    }
}
</script>

<template>
    <!-- 时间轴区域 -->
    <div
        class="h-full w-full bg-gray-900 flex border-t border-white/10"
        ref="linePanel">
        <!-- timeline tool -->
        <div class="h-full w-50 bg-gray-950 border-r border-white/10 p-2 shrink-0
            flex flex-col" @click.stop>
            <input type="range" step="0.25"
                min="0.5" max="30" :value="zoomLevel"
                @input="onLineZoomInput"
                @click.stop
                class="!h-2 !w-full !rounded-md !cursor-pointer t-range !my-2 !col-span-full
                    [--range-ed:var(--color-gray-300)]  [--range-un:var(--color-slate-700)]
                "
                :style="{ '--range-at': zoomLevel, '--range-max': 30, '--range-min': 0.5 }"
            />
            <div class="grid
                relative grid-cols-3">
                <div class="flex w-full h-full items-center justify-center"@click.stop>
                    <t-icon-btn :icon="svgs.split" css="w-7 h-7" bgCss="w-11 h-11"
                        @click.stop="onSplitClick"
                        title="剪断"
                    />
                </div>

                <div class="flex w-full h-full items-center justify-center"@click.stop>
                    <t-icon-btn :icon="deleteIcon" css="w-7 h-7" bgCss="w-11 h-11"
                        @click.stop="onDeleteClick"
                        title="删除"
                    />
                </div>
            </div>
            <div class="w-full mt-auto">
                <t-button text="导出视频" color="linear-gradient(45deg, var(--color-blue-500), var(--color-purple-600))"
                    @click="onExportClick"/>
            </div>
        </div>
        <!-- timeline content -->
        <div class="h-full relative overflow-auto timeline-content flex-1
            w-full flex flex-col" :style="{ '--line-w': 20 * baseUnit * 5 + 'px' }"
            @mousedown="onLineMouseDown"
            @mouseup="onLineMouseUp"    
            @mousemove="onLineMouseMove"
            @mouseleave="onLineMouseLeave"
            @scroll="onLineMouseScroll"
            @wheel="onLineWheel"
            @drop.prevent="onTimelineContentDrop"
            @dragover.prevent
        >
            <div class="h-8 w-[var(--line-w)] sticky z-30 border-t-[0.75rem] border-gray-950
                flex justify-start shrink-0 top-0 shadow-md shadow-gray-950
                bg-[size:var(--graduation-unit)]
                [--color-1:var(--color-gray-600)] [--color-2:var(--color-gray-900)]
            "   style="background-image:
                    repeating-linear-gradient(to bottom, transparent 0, transparent 10px, var(--color-2) 10px, var(--color-2) 32px),
                    repeating-linear-gradient(to right,
                        var(--color-1) 0, var(--color-1) 1px,
                        var(--color-2) 1px, var(--color-2) calc(var(--graduation-unit))
                    );"
                :style="{ '--graduation-unit': graduationUnit + 'px' }"
                >
                <div v-for="v, k in ticks" class="absolute border-l border-gray-500
                    pl-1 text-[12px] h-4 text-gray-400" :style="{left: v.left}"
                    >
                    {{ v.time }}
                </div>
            </div>
            <!-- timeline trackPanel -->
            <div class="w-[var(--line-w)] flex-1 flex flex-col gap-2 mb-4 track-panel">
                <template v-for="v, k in trackList">
                    <div class="w-full h-2 bg-gray-900 track-gap transition-colors" :data="k"></div>
                    <div class="bg-gray-800 w-[var(--line-w)] h-16 relative
                        flex track"
                        :data-track-id="v.id"
                        @drop.prevent="(e) => onTrackDrop(e, v.id)"
                        @dragover.prevent>

                        <div v-for="vv, kk in v.clips" draggable="true"
                            class="absolute h-full border-[0.15rem] rounded-md cursor-pointer
                                clip bg-purple-950 overflow-hidden"
                            :style="{
                                borderColor: focusClip?.id === vv.id ? 'var(--color-green-600)' : 'var(--color-purple-900)',
                                left: `calc(var(--line-w) / 1200 * ${vv.timelineStart})`,
                                width: `calc(var(--line-w) / 1200 * ${vv.outPoint - vv.inPoint})`
                            }"
                            :id="vv.id"
                            @mousedown="onCLipClick(vv)"
                        >
                            <div class="flex h-full overflow-hidden py-1" :draggable="false">
                                <template v-if="timeline.thumbnail.has(vv.metaData.path)">
                                    <img v-for="(thumb, idx) in getClipThumbnails(vv)" :src="thumb" 
                                        class="h-full object-cover object-left"
                                        :draggable="false"
                                        :key="`thumb-${vv.id}-${idx}`"
                                    />
                                </template>
                            </div>
                        </div>

                        <div
                            class="h-full sticky left-0 z-10 text-[13px] text-gray-300"
                        >
                        </div>
                    </div>
                </template>
                <div class="w-full h-2 bg-gray-900 track-gap transition-colors" :data="trackList.length"></div>
            </div>

            
            <!-- 播放指针 -->
            <div class="absolute top-0 border-l w-0 h-full border-white left-0 z-40
                 will-change-transform"
                ref="lineIndex" @click.stop>
                <div class="w-3 h-3 rotate-45 bg-white ml-[calc(-0.375rem-.5px)] -mt-1.5"
                    @click.stop></div>
                <div class="text-[0.75rem] text-gray-300 ml-1.5 -mt-2"
                    @click.stop>{{ indexStr }}</div>
            </div>
        </div>
        
        <Loading lid="line" />
    </div>
</template>

<style scoped>
</style>
