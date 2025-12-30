import { useRoute } from "vue-router"
import type { Option } from "@/models/common/Option"
import { nextTick, onMounted, reactive, ref, watch } from "vue"
import { useBus } from "@/store/useBus"
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'
import useTimelineStore from "@/store/useTimelineStore"
import { getVideoTaskStatus, postVideoSubtitleTranslate } from "@/service/videoService"
import useTabStore from "@/store/useTabStore"
import type { SubtitleVO } from "@/models/core/VO/SubtitleVO"
import { SubtitleEntity } from "@/models/core/Entity/SubtitleEntity"
import type { SubtitleTranslateDTO } from "@/models/core/DTO/VideoServiceDTO"

export default function useVideoInfo() {
    const route = useRoute()
    const bus = useBus()
    const timeline = useTimelineStore()
    const tabStore = useTabStore()

    const subtitle = reactive<SubtitleVO>({
        editingTextIndex: -1,
        editingTranslateIndex: -1,
        translatingIndex: -1,
        value: new SubtitleEntity()
    })
    const isGenerating = ref(false)
    const isTranslating = ref(false)
    const currentPlayingIndex = ref<number | null>(null) // 当前播放的片段索引
    const targetLanguage = ref('en')

    const { videoName, videoPath, taskId } = route.query
    const translateOptions = [
        { name: '英文', value: 'en' },
        { name: '中文', value: 'zh' },
        { name: '日文', value: 'ja' },
        { name: '法文', value: 'fr' },
    ]
    const common = {
        formatTime(seconds: number) {
            if (isNaN(seconds) || seconds < 0) return "00:00.00";
            
            const totalSeconds = common.round(seconds)
            
            const minutes = Math.floor(totalSeconds / 60);
            const remainingSeconds = totalSeconds % 60;
            
            const formattedMinutes = String(minutes).padStart(2, '0');
            const secondsInt = Math.floor(remainingSeconds);
            const secondsDecimal = Math.round((remainingSeconds - secondsInt) * 100);
            const formattedSeconds = `${String(secondsInt).padStart(2, '0')}.${String(secondsDecimal).padStart(2, '0')}`;
            
            return `${formattedMinutes}:${formattedSeconds}`;
        },
        parseTime(timeString: string) {
            if (!timeString) return 0;
            
            const regex = /^(\d+):(\d+\.\d+)$/;
            const match = timeString.match(regex);
            
            if (match) {
                const minutes = parseInt(match[1], 10);
                const seconds = parseFloat(match[2]);
                return common.round(minutes * 60 + seconds);
            }
            
            const parsed = parseFloat(timeString);
            return isNaN(parsed) ? 0 : common.round(parsed);
        },
        round(value: number) {
            return  Math.round(value * 100) / 100;
        },
        async mountSubtitle() {
            timeline.getClipAttr(videoPath as string, 'subtitle')?.removeUrl()
            subtitle.value.removeUrl()
            subtitle.value.getUrl()
            timeline.setClipAttr(videoPath as string, 'subtitle', subtitle.value);
            await tabStore.saveTabDetail({
                subtitle: subtitle.value.toDTO()
            })
        }
    }

    bus.emit('showLoading', 'detail', '正在加载字幕')
    new Promise<void>(async (resolve) => {
        const id = taskId as string|null
        if (id && (await getVideoTaskStatus(id)).data.status.subtitle !== 'completed') {
            bus.emit('showLoading', 'detail', '字幕生成中，请稍等')

            const unwatch = watch(() => subtitle.value, () => {
                unwatch()
                resolve()
            }, {deep: true})
        } else {
            const _subtitle = (await tabStore.getTabDetail())?.subtitle
            if (_subtitle) {
                subtitle.value = new SubtitleEntity(_subtitle)
            } else {
                subtitle.value.insertSegment(0, {
                    text: '',
                    start: 0,
                    end: 1,
                    translate: ''
                })
            }
            await common.mountSubtitle()
            resolve()
        }
    }).then(() => {
        nextTick(() => {
            bus.emit('closeLoading', 'detail')
        })
    })
    onMounted(() => {
        bus.on('syncTime', (time) => {
            if (time > -1) {
                for (let i = 0; i < subtitle.value.transcript.segments.length; i++) {
                    const segment = subtitle.value.transcript.segments[i]
                    if (time >= segment.start && time <= segment.end) {
                        currentPlayingIndex.value = i
                        break
                    }
                }
            }
        })
    })

    return {
        videoName,
        subtitle,
        isGenerating,
        isTranslating,
        currentPlayingIndex,
        translateOptions,
        targetLanguage,
        
        formatTime: common.formatTime,
        parseTime: common.parseTime,
        round: common.round,
        adjustTime,
        confirmGenerate,
        playSegment,
        saveSubtitle,
        deleteSegment,
        insertSegment,
        confirmTranslate,
        onTextClick,
        onTextBlur,
        onTranslateClick,
    }

    async function adjustTime(type: 'start' | 'end', index: number, value: number) {
        const segment = subtitle.value.getSegment(index)
        if (!segment) return
        
        const start = type === 'start' ? 
            common.round(segment.start + value) : 
            common.round(segment.start);
            
        const end = type === 'end' ? 
            common.round(segment.end + value) : 
            common.round(segment.end);
        
        subtitle.value.setTimeRange(segment, start, end)
        await common.mountSubtitle()
    }

    async function confirmGenerate() {
        isGenerating.value = false
        bus.emit('showLoading', 'detail', '正在生成字幕...')
        SubtitleEntity.getVideoSubtitle(videoPath as string).then(async preSubtitle => {
            if (preSubtitle) {
                subtitle.value = preSubtitle
                await common.mountSubtitle()
            } else {
                bus.emit('message', '生成字幕失败', 'error')
            }
        }).finally(() => {
            bus.emit('closeLoading', 'detail')
        })
    }

    function playSegment(index: number) {
        const segment = subtitle.value.getSegment(index)
        if (!segment) return
        
        if (currentPlayingIndex.value === index) {
            bus.emit('syncTime', -1)
            currentPlayingIndex.value = null
            return
        }

        currentPlayingIndex.value = index
        bus.emit('syncTime', -1)
        bus.emit('syncTime', segment.start + 0.01, true)
    }

    async function saveSubtitle() {
        try {
            const vttContent = subtitle.value.getVttStr()
            
            const savePath = await save({
                defaultPath: `${videoName || 'subtitle'}.vtt`,
                filters: [{
                    name: '字幕文件',
                    extensions: ['vtt']
                }]
            })
            
            if (!savePath) return
            
            const encoder = new TextEncoder()
            const data = encoder.encode(vttContent)
            
            await writeFile(savePath, data)
            
            bus.emit('message', '字幕保存成功', 'success')
            await common.mountSubtitle()
        } catch (error) {
            console.error('保存字幕失败', error)
            bus.emit('message', '保存字幕失败', 'error')
        }
    }

    async function deleteSegment(index: number) {
        if (subtitle.value.transcript.segments.length <= 1) {
            bus.emit('message', '至少保留一个字幕片段', 'warning')
            return
        }

        subtitle.value.transcript.segments.splice(index, 1)
        
        subtitle.value.transcript.text = subtitle.value.transcript.segments
            .map(segment => segment.text)
            .join(' ')
            
        bus.emit('message', '删除字幕片段成功', 'success')
        await common.mountSubtitle()
    }

    async function insertSegment(index: number) {
        const currentSegment = subtitle.value.getSegment(index)
        if (!currentSegment) return
        
        const nextSegment = subtitle.value.getSegment(index + 1)
        let endTime = currentSegment.end + 1

        if (nextSegment) {
            endTime = common.round((currentSegment.end + nextSegment.start) / 2)
        }
        
        const newSegment = {
            text: '',
            start: currentSegment.end,
            end: endTime,
            translate: ''
        }
        
        subtitle.value.insertSegment(index + 1, newSegment)
        await common.mountSubtitle()
    }

    function confirmTranslate() {
        bus.emit('showLoading', 'detail', '正在翻译字幕...')
        
        let translateDTO: SubtitleTranslateDTO = {}
        let filename: string|undefined = undefined
        if (subtitle.translatingIndex > -1) {
            translateDTO[subtitle.translatingIndex.toString()] = subtitle.value.getSegment(subtitle.translatingIndex)!.text
            subtitle.translatingIndex = -1
        } else {
            isTranslating.value = false
            filename = videoName as string
            translateDTO = subtitle.value.transcript.segments.reduce<SubtitleTranslateDTO>((p, v, k) => {
                return p[k.toString()] = v.text, p
            }, {})
        }
        postVideoSubtitleTranslate(targetLanguage.value, translateDTO, filename).then(async res => {
            if (res.data) {
                Object.entries(res.data).forEach(([k, v]) => {
                    subtitle.value.setTranslate(parseInt(k), v)
                })
                await common.mountSubtitle()
            } else {
                bus.emit('message', '翻译字幕失败', 'error')
            }
        }).finally(() => {
            bus.emit('closeLoading', 'detail')
        })
    }

    function onTextClick(index: number) {
        subtitle.editingTextIndex = index
        nextTick(() => {
            const textArea = document.querySelector<HTMLTextAreaElement>('.text-area')
            textArea?.focus()
        })
    }

    async function onTextBlur() {
        subtitle.editingTextIndex = -1
        subtitle.editingTranslateIndex = -1
        await common.mountSubtitle()
    }

    function onTranslateClick(index: number) {
        subtitle.editingTranslateIndex = index
        if (!subtitle.value.getSegment(index)?.translate) {
            subtitle.value.setTranslate(index, '')
        }
        nextTick(() => {
            const textArea = document.querySelector<HTMLTextAreaElement>('.translate-area')
            textArea?.focus()
        })
    }
}