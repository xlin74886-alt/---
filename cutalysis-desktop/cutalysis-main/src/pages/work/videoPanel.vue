<script lang="ts">
import Loading from '@/views/Loading.vue';
import useVideoPanel from './composables/useVideoPanel.ts';
import close from '@/assets/icons/topbar/dismiss.png'
import usePlayer from './composables/usePlayer.ts';

export default {
    setup(props) {
        const modules = import.meta.glob(`@/assets/icons/video/*.svg`, { 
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
            ...useVideoPanel(props.setLinePanel!),
            ...usePlayer(),
            close,
            svgs,
        }
    },
    props: {
        isOpenLinePanel: Boolean,
        isOpenFilePanel: Boolean,
        setLinePanel: Function,
        setFilePanel: Function,
    },
    components: {
        Loading,
    }
}
</script>
<template>
    <div class="flex-1 flex flex-col bg-gray-950 videoPanel relative h-full"
        @drop.prevent="onVideoDropImp" id="videoPanel"
    >
        <div class="flex flex-col h-full">
            <!-- tab -->
            <div class="h-[2.35rem] w-full flex relative bg-gray-950"
                :style="{height: isTabScroll ? '2.35rem' : '2.25rem'}"
            >
                <!-- 标签页区域 -->
                <div class="flex-1 overflow-hidden rotate-180"
                    ref="videoTabWrapper"
                >
                    <div class="video-tab-scroll"
                        :style="{
                            '--w': `${tabWrapperSize.w}px`,
                            '--h': `${tabWrapperSize.h}px`
                        }"
                    >
                        <div class="video-tab-inner flex">
                            <div v-for="(v, k) in videoTabList"
                                class="h-full flex items-center cursor-pointer text-sm border-t-1 border-r pl-6 pr-8
                                border-zinc-800 text-gray-400 hover:text-white shrink-0
                                rotate-180 relative group"
                                style="scrollbar-width: 1px;"
                                :class="[videoTabIndex === k ? '!border-t-blue-600 !border-b-gray-900 text-white bg-gray-900' : '',
                                    isTabScroll ? 'border-t-3' : 'border-t-1'
                                ]"
                                @click="chooseTab(k)"
                            >{{ v.name }}
                                <t-icon-btn :icon="close"
                                    css="!w-4 !h-4"
                                    class="!absolute right-2 group-hover:opacity-100 opacity-0"
                                    bgCss="!w-5 !h-5"
                                    @click.stop="closeTab(k)"
                                />

                            </div>
                            <div class="flex-1 h-full"
                                ref="blank"
                            ></div>
                        </div>
                    </div>
                </div>

                <!-- 固定按钮区域 -->
                <div class="shrink-0 h-full flex items-center justify-end gap-1 px-1">
                    <t-icon-btn :icon="svgs.file_manager" css="w-5 h-5" bgCss="w-7 h-7"
                        title="文件面板"
                        :selected="isOpenFilePanel"
                        @click="setFilePanel?.(!isOpenFilePanel)"
                    />
                    <t-icon-btn :icon="svgs.cut" css="w-5 h-5" bgCss="w-7 h-7"
                        title="视频剪辑模式"
                        :selected="isOpenLinePanel"
                        @click="setLinePanel?.(!isOpenLinePanel)"
                    />
                </div>
            </div>

            <!-- video elements -->
            <div v-show="videoTabList.length" class="flex-1 min-h-0 relative bg-gray-900 overflow-hidden">
                <div class="bg-gray-950 aspect-video max-h-full max-w-full m-auto
                    overflow-hidden relative flex items-center justify-center"
                    :style="{aspectRatio: playerState.aspect}"
                >
                    <video v-for="v, k in videoClipList" :key="k"
                        ref="videos"
                        class="object-contain w-full h-full absolute"
                        controlslist="nodownload noremoteplayback noplaybackrate"
                        disablepictureinpicture
                        :src="v.url"
                        :style="{zIndex: 10 - v.z}"
                        :id="v.id"
                    >
                        <track v-if="v.subtitle && v.subtitle.url && playerState.showSubtitle"
                            kind="captions"
                            :src="v.subtitle!.url"
                            srclang="zh" default
                        />
                    </video>
                    <div class="absolute px-10 py-6 bg-black/70 z-30 rounded-lg flex text-2xl"
                        v-show="playerState.showTimeDisplay"
                        :class="{'opacity-0': !playerState.showTimeDisplay, 'opacity-100': playerState.showTimeDisplay}"
                        style="transition: opacity 0.3s"
                    >
                        <div class="text-white">{{ currentTimeStr + '/' }}</div>
                        <div class="text-gray-400">{{ lastTimeStr }}</div>
                    </div>
                    <Loading lid="video" />
                </div>
            </div>

            <!-- video control bar -->
            <div v-show="videoTabList.length" class="h-9 shrink-0 bg-gray-900 w-full
                flex justify-between items-center px-2 gap-4 relative">

                <t-icon-btn css="w-5 h-5" bgCss="w-7 h-7"
                    :icon="playerState.isPlaying ? svgs.play : svgs.pause"
                    @click="onPlayBtnClick"
                    title="播放/暂停"
                ></t-icon-btn>

                <div class="flex-1 relative">
                    <div class="relative w-full flex items-center justify-center">
                        <input type="range" step="0.01"
                            min="0" :max="maxDuration"
                            v-model.number="playerState.currentTime"
                            :style="{
                                '--range-at': playerState.currentTime,
                                '--range-min': 0,
                                '--range-max': maxDuration
                            }"
                            class="!h-2 !w-full !rounded-md !cursor-pointer t-range
                                [--range-ed:var(--color-gray-300)]  [--range-un:var(--color-slate-700)]
                            "
                            @input="onPlayerRangeInput"
                            @mouseup="onPlayerRangeMouseUp"
                            @mousemove="onPlayerRangeMouseMove"
                            @mouseleave="onPlayerRangeMouseLeave"
                        />
                        <div class="absolute left-0 w-full h-2 pointer-events-none" v-if="playerState.hasSyllabus">
                            <div v-for="(item, index) in playerState.syllabus" :key="index"
                                class="absolute h-full w-1.5 bg-gray-900 z-10"
                                :style="{
                                    left: `${(item.data / maxDuration) * 100}%`,
                                }"
                                :title="item.name"
                            ></div>
                        </div>
                        <div v-if="!isNaN(playerState.hoverTime) && playerState.hasSyllabus"
                            class="absolute bottom-6 left-0 transform -translate-x-1/2 bg-gray-900 z-50
                            text-white px-2 py-1 rounded text-sm whitespace-nowrap pointer-events-none"
                            :style="{ left: `${(playerState.hoverTime / maxDuration) * 100}%` }"
                        >
                            {{ getChapterName(playerState.hoverTime) }}
                        </div>
                    </div>
                </div>

                <div class="text-sm truncate">{{ currentTimeStr }} / {{ maxTimeStr }}</div>

                <t-icon-btn css="w-5 h-5" bgCss="w-7 h-7"
                    :icon="[svgs.speaker_mute, svgs.speaker_1, svgs.speaker_2][Math.floor((playerState.volumn+0.4)/0.5)]"
                    class="peer"
                    @click="onVolumnBtnClick"
                    title="音量"
                ></t-icon-btn>

                <div class="absolute bg-gray-950 overflow-hidden border border-white/10 border-b-gray-950
                    bottom-[calc(2.25rem-1px)] w-9 h-25 p-2 flex flex-col items-center justify-between
                    -right-130 transition-all delay-300 duration-0 z-30
                    peer-hover:right-23 peer-hover:delay-0 hover:right-23 hover:delay-0
                ">
                    <p class="text-[12px]">{{ (playerState.volumn || 0) * 100 }}</p>
                    <input type="range" style="writing-mode: vertical-lr;"
                        v-model.number="playerState.volumn"
                        min="0" max="1" step="0.1"
                        class="w-1 h-15 rotate-180"
                        @input="onVolumnRangeInput"
                    >
                </div>

                <t-icon-btn :icon="svgs.subtitle" css="w-5 h-5" bgCss="w-7 h-7"
                    @click="onSubtitleBtnClick"
                    title="字幕"
                    :disabled="!playerState.hasSubtitle"
                    :selected="playerState.hasSubtitle && playerState.showSubtitle"
                ></t-icon-btn>

                <t-icon-btn :icon="svgs.fullscreen" css="w-5 h-5" bgCss="w-7 h-7"
                    @click="onFullScreenBtnClick"
                    title="全屏"
                ></t-icon-btn>

            </div>

            <!-- else -->
            <div v-show="!videoTabList.length" class="flex items-center justify-center w-full h-full text-gray-200">
                拖动视频文件到这里预览
            </div>
        </div>
        
        <div class="absolute bg-blue-200/50 w-full h-full pointer-events-none"
            :class="[isShowVideoOverlay ? 'opacity-100' : 'opacity-0']"
        ></div>

        <Loading lid="videoPanel" />
    </div>
</template>
<style scoped>
.video-tab-scroll::-webkit-scrollbar {
    width: 0.1rem;
    position: absolute;
}
.video-tab-scroll {
    width: var(--h);
    height: var(--w);
    transform: translateX(var(--w)) rotate(90deg);
    transform-origin: left top;
    overflow: hidden auto;
    position: relative;
    direction: rtl;
}
.video-tab-inner{
    position: absolute;
    width: var(--w);
    height: var(--h);
    transform-origin: right top;
    transform: rotate(-90deg);
    left: calc(-1 * var(--w));
}
</style>