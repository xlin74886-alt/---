<script lang="ts">
import useSubtitleEidtor from "../composables/useSubtitleEidtor"
import Loading from '@/views/Loading.vue'
import play from '@/assets/icons/video/play.svg'
import pause from '@/assets/icons/video/pause.svg'
import saveClip from '@/assets/icons/saveClip.svg'
import saveSubtitleIcon from '@/assets/icons/saveSubtitle.svg'
import insert from '@/assets/icons/insert.svg'
import deleteIcon from '@/assets/icons/home/delete.svg'
import translate from '@/assets/icons/translate.svg'
import importIcon from '@/assets/icons/import.svg'

export default {
    components: {
        Loading
    },
    setup() {
        return {
            ...useSubtitleEidtor(),
            play,
            pause,
            saveClip,
            saveSubtitleIcon,
            insert,
            deleteIcon,
            translate,
            importIcon,
        }
    }
}
</script>

<template>
    <div class="relative w-full h-full flex flex-col overflow-hidden">
        <div class="flex items-center gap-1 sticky top-0 bg-gray-900 z-20 p-2 shadow-md shadow-black">
            <t-button
                text="生成字幕"
                class="!h-7 mr-auto self-center"
                @click="isGenerating = true"
            ></t-button>

            <t-icon-btn :icon="translate" css="w-5 h-5" bgCss="w-7 h-7" title="翻译字幕" @click="isTranslating = true;" />
            <t-icon-btn :icon="saveSubtitleIcon" css="w-5 h-5" bgCss="w-7 h-7" title="保存字幕" @click="saveSubtitle" />
        </div>
        <div class="flex-1 overflow-y-auto flex flex-col px-2 py-4 gap-4">
            <div v-for="v, k in subtitle.value.transcript.segments" 
                class="flex transition-all duration-200"
            >
                <!-- 内容区域 -->
                <div :class="[
                        'flex-1 p-2 pt-1 rounded-lg transition-all border',
                        currentPlayingIndex === k ? 'bg-gray-900 border-blue-300 shadow-lg' : 'border-gray-700 bg-gray-950'
                    ]">
                    <!-- 按钮栏 -->
                    <div class="flex items-center gap-2 mb-1">
                            <!-- 序号圆点 -->
                        <div :class="[
                                'w-5 h-5 shrink-0 rounded-full relative flex items-center justify-center text-[10px] text-white transition-colors', 
                                currentPlayingIndex === k ? 'bg-blue-500' : 'bg-purple-700'
                            ]">
                            {{ k + 1 }}
                            <!-- 播放指示器 -->
                            <div v-if="currentPlayingIndex === k" class="absolute -inset-1 rounded-full border-2 border-blue-300 play-indicator"></div>
                        </div>
                        <t-icon-btn :icon="currentPlayingIndex === k ? play : pause" 
                            :class="[
                                currentPlayingIndex === k ? 'text-blue-400' : ''
                            ]"
                            css="w-5 h-5" 
                            bgCss="w-6 h-6" 
                            :title="currentPlayingIndex === k ? '暂停播放' : '开始播放'" 
                            @click="playSegment(k)" />
                        <span :class="[
                            'text-sm font-medium',
                            currentPlayingIndex === k ? 'text-blue-400' : 'text-gray-400'
                        ]">{{ round(v.end - v.start) }}s</span>
                        <div class="ml-auto flex items-center gap-2">
                            <!-- <t-icon-btn :icon="saveClip" css="w-5 h-5" bgCss="w-6 h-6" title="保存片段" /> -->
                            <t-icon-btn :icon="deleteIcon" css="w-5 h-5" bgCss="w-6 h-6" title="删除字幕" 
                                @click="deleteSegment(k)" />
                            <t-icon-btn :icon="insert" css="w-5 h-5" bgCss="w-6 h-6" title="在下方插入" 
                                @click="insertSegment(k)" />
                        </div>
                    </div>

                    <!-- 时间和文本区域 -->
                    <div class="flex gap-1">
                        <!-- 时间计数器 -->
                        <div class="flex flex-col gap-1">
                            <div class="flex items-center">
                                <div class="flex items-center bg-gray-800 rounded-md overflow-hidden group border border-gray-700">
                                    <button @click="adjustTime('start', k, -0.01)" class="group-hover:opacity-100 opacity-0
                                        w-4 h-7 flex items-center justify-center
                                        hover:bg-gray-700 focus:outline-none text-gray-300"
                                    >-</button>
                                    <input :value="formatTime(v.start)" 
                                        @input="e => v.start = parseTime((e.target as HTMLInputElement).value)"
                                        class="w-14 bg-transparent text-center text-xs text-white focus:outline-none">
                                    <button @click="adjustTime('start', k, 0.01)" class="group-hover:opacity-100 opacity-0
                                        w-4 h-7 flex items-center justify-center
                                        hover:bg-gray-700 focus:outline-none text-gray-300"
                                    >+</button>
                                </div>
                            </div>

                            <div class="flex items-center">
                                <div class="flex items-center bg-gray-800 rounded-md overflow-hidden group border border-gray-700">
                                    <button @click="adjustTime('end', k, -0.01)" class="group-hover:opacity-100 opacity-0
                                        w-4 h-7 flex items-center justify-center
                                        hover:bg-gray-700 focus:outline-none text-gray-300"
                                    >-</button>
                                    <input :value="formatTime(v.end)"
                                        @input="e => v.end = parseTime((e.target as HTMLInputElement).value)"
                                        class="w-14 bg-transparent text-center text-xs text-white focus:outline-none">
                                    <button @click="adjustTime('end', k, 0.01)" class="group-hover:opacity-100 opacity-0
                                        w-4 h-7 flex items-center justify-center
                                        hover:bg-gray-700 focus:outline-none text-gray-300"
                                    >+</button>
                                </div>
                            </div>
                        </div>

                        <!-- 文本区域 -->
                        <div class="flex-1 flex flex-col gap-1">
                            <div class="bg-gray-800 border border-gray-700 rounded-md flex relative">
                                <input type="text" 
                                    class="flex-1 px-3 h-7 text-sm text-white placeholder-gray-500 w-1
                                        focus:outline-none focus:border-blue-500 transition-colors"
                                    placeholder="请输入字幕内容..."
                                    :value="v.text"
                                    @click="onTextClick(k)"
                                    >

                                <div v-if="subtitle.editingTextIndex === k" class="absolute -left-[1px] -right-[1px] -top-[1px]
                                    bg-gray-800 border border-blue-300 rounded-md shadow-xl
                                    z-30 overflow-hidden">
                                    <t-area class="text-area w-full resize-none px-3 text-sm text-white leading-7 outline-none"
                                        v-model:value="v.text" @blur="onTextBlur" @keyup.enter="onTextBlur"/>
                                    <div class="flex w-full px-3 items-center">
                                        <div class="text-[10px] text-gray-400">正在编辑原文字幕...</div>
                                    </div>
                                </div>
                            </div>
                            <div class="bg-gray-800 border border-gray-700 rounded-md flex items-center pl-1 relative">
                                <t-nav-item class="!w-16 shrink-0" :pre="translate" active text="译" @click="subtitle.translatingIndex = k;" />
                                <input type="text" 
                                    class="flex-1 px-3 h-7 text-sm text-white placeholder-gray-500 w-1
                                        focus:outline-none focus:border-blue-500 transition-colors"
                                    placeholder="请输入翻译内容..."
                                    v-model="v.translate"
                                    @click="onTranslateClick(k)"
                                    >

                                <div v-if="subtitle.editingTranslateIndex === k" class="absolute -left-[1px] -right-[1px] -top-[1px]
                                    bg-gray-800 border border-blue-300 rounded-md shadow-xl
                                    z-30 overflow-hidden">
                                    <t-area class="text-area w-full resize-none px-3 text-sm text-white leading-7 outline-none"
                                        v-model:value="v.translate" @blur="onTextBlur()" @keyup.enter="onTextBlur"/>
                                    <div class="flex w-full px-3 items-center">
                                        <div class="text-[10px] text-gray-400">正在编辑译文字幕...</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <t-dialog v-model="isGenerating" title="生成字幕">
            <div class="p-4">
                生成字幕将会覆盖当前字幕，确定要继续吗？
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <t-button text="取消" @click="isGenerating = false" />
                    <t-button text="确定" type="primary" @click="confirmGenerate" />
                </div>
            </template>
        </t-dialog>
        <t-dialog v-model="isTranslating" title="翻译全部字幕">
            <div class="p-4 flex gap-4">
                目标语言：
                <t-select :options="translateOptions" v-model="targetLanguage" />
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <t-button text="取消" @click="isTranslating = false" />
                    <t-button text="确定" type="primary" @click="confirmTranslate" />
                </div>
            </template>
        </t-dialog>
        <t-dialog :model-value="subtitle.translatingIndex > -1" title="翻译字幕"
                @update:model-value="subtitle.translatingIndex = -1"
        >
            <div class="p-4 gap-4 flex flex-col">
                <div class="flex">
                    字幕原文：
                    <div class="flex-1">{{ subtitle.value.getSegment(subtitle.translatingIndex)?.text }}</div>
                </div>
                <div class="flex gap-4">
                    目标语言：
                    <t-select :options="translateOptions" v-model="targetLanguage" />
                </div>
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <t-button text="取消" @click="subtitle.translatingIndex = -1" />
                    <t-button text="确定" type="primary" @click="confirmTranslate" />
                </div>
            </template>
        </t-dialog>
    </div>
</template>

<style scoped>
.play-indicator {
    animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
</style> 