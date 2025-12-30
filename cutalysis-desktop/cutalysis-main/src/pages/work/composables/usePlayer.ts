import { SubtitleEntity } from "@/models/core/Entity/SubtitleEntity";
import { useBus } from "@/store/useBus";
import useTabStore from "@/store/useTabStore";
import useTimeline from "@/store/useTimelineStore";
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, useTemplateRef, watch, watchEffect } from "vue";

export default function usePlayer() {
    const timeline = useTimeline()
    const bus = useBus()
    const tabStore = useTabStore()

    const videoPanel = ref<HTMLElement>()
    const videos = useTemplateRef<HTMLVideoElement[]>('videos')
    const playerState = reactive({
        currentTime: 0,
        volumn: 1,
        isPlaying: false,
        aspect: 16 / 9,
        hasSubtitle: false,
        showSubtitle: true,
        currentPath: '',
        showTimeDisplay: false,
        hasSyllabus: false,
        syllabus: [] as { data: number; name: string }[],
        hoverTime: NaN
    })
    
    let timeDisplayTimer: number | null = null
    
    // 添加上一次的时间记录
    const lastTime = ref(0)

    let animationFrameId = 0
    let isDestroyed = false
    const common = {
        getVideoEl(id: string) {
            return videos.value?.find(v => v.getAttribute('id') === id)
        },
        addFn(map: Map<number, Array<() => void>>, time: number, fn: ()=>void) {
            if (!map.has(time)) {
                map.set(time, []);
            }
            map.get(time)!.push(fn)
        },
        pausePlayer() {
            if (isDestroyed) return
            cancelAnimationFrame(animationFrameId)
            playerState.isPlaying = false
            videos.value?.forEach(v => {
                try {
                    v.pause()
                } catch (error) {
                    console.error('暂停视频失败:', error)
                }
            })
            cancelAnimationFrame(animationFrameId)
        },
        playPlayer() {
            if (isDestroyed) return
            playerState.isPlaying = true
            const current = playerState.currentTime
            
            videoClipList.value.forEach((clip) => {
                const video = common.getVideoEl(clip.id)
                if (!video) return

                try {
                    if (current >= clip.timelineStart && current < clip.getTimelineEnd()) {
                        video.currentTime = current - clip.timelineStart + clip.inPoint
                        video.style.setProperty('opacity', '1')
                        if (playerState.isPlaying) {
                            console.log('videoplay')
                            video.play().catch(err => {
                                console.error('播放失败:', err)
                                common.pausePlayer()
                            })
                        }
                    } else {
                        video.currentTime = clip.inPoint
                        video.style.setProperty('opacity', '0')
                        video.pause()
                    }
                    let lastTime = 0;
            
                    const update = () => {
                        // console.log('play update, ', playerState.isPlaying, playerState.currentTime, maxDuration.value)
                        if (!playerState.isPlaying || playerState.currentTime >= maxDuration.value) {
                            playerState.isPlaying = false
                            return
                        }
                        
                        const now = Date.now();
                        const deltaTime = (now - lastTime) / 1000;
                        lastTime = now

                        playerState.currentTime += deltaTime
                        bus.emit('syncTime', playerState.currentTime)
                        
                        common.executeScheduledEvents(deltaTime)
                        
                        animationFrameId = requestAnimationFrame(update);
                    }
                    lastTime = Date.now();
                    animationFrameId = requestAnimationFrame(update);
                } catch (error) {
                    console.error('设置视频状态失败:', error)
                    common.pausePlayer()
                }
            })
        },
        cursorPlayer(time: number) {
            if (isDestroyed) return
            common.pausePlayer()

            videoClipList.value.forEach((clip) => {
                const video = common.getVideoEl(clip.id)
                if (!video) return

                try {
                    if (time >= clip.timelineStart && time < clip.getTimelineEnd()) {
                        video.currentTime = time - clip.timelineStart + clip.inPoint
                        video.style.setProperty('opacity', '1')
                    } else {
                        video.currentTime = clip.inPoint
                        video.style.setProperty('opacity', '0')
                    }
                } catch (error) {
                    console.error('设置视频时间失败:', error)
                }
            })
        },
        executeScheduledEvents(timeWindow: number) {
            const current = playerState.currentTime;
            const schedule = scheduleMap.value;
            
            Array.from(schedule.keys())
                .filter(time => time > current - timeWindow && time <= current)
                .sort((a, b) => a - b)
                .forEach(time => {
                    schedule.get(time)?.forEach(callback => {
                    try {
                        callback();
                    } catch (error) {
                        console.error('执行调度事件失败:', error);
                    }
                    })
                });
        },
        showTimeDisplay() {
            playerState.showTimeDisplay = true
            
            if (timeDisplayTimer !== null) {
                clearTimeout(timeDisplayTimer)
            }
            timeDisplayTimer = window.setTimeout(() => {
                playerState.showTimeDisplay = false
                timeDisplayTimer = null
            }, 1000)
        }
    }

    const videoClipList = computed(() => {
        const tab = tabStore.getTab()
        if (tab) {
            playerState.currentPath = tab.path
        }
        
        if (!playerState.hasSubtitle && tabStore.isCurrentTabVideoSubtitleCompleted) {
            nextTick(async () => {
                const detail = await tabStore.getTabDetail()
                console.log('watch current tab video subtitle completed', tabStore.videoTabIndex, tab, detail)
                if (tab && detail && detail.subtitle) {
                    let subtitle: SubtitleEntity|undefined
                    subtitle = timeline.getClipAttr(tab.path, 'subtitle',)
                    if (subtitle) {
                        URL.revokeObjectURL(subtitle.url)
                    } else {
                        subtitle = new SubtitleEntity(detail.subtitle)
                    }
                    subtitle.getUrl()
                    console.log('timeline set subtitle', subtitle)
                    timeline.setClipAttr(tab.path, 'subtitle', subtitle);
                }
            })
        }
        
        playerState.hasSubtitle =
        playerState.showSubtitle =
        tabStore.isCurrentTabVideoSubtitleCompleted

        if (!playerState.hasSyllabus && tabStore.currentTabVideoSyllabusEnds.length > 0) {
            playerState.syllabus =
            tabStore.currentTabVideoSyllabusEnds
            console.log(playerState.syllabus)
        }
        
        playerState.hasSyllabus = 
        tabStore.currentTabVideoSyllabusEnds.length > 0

        return timeline.trackList.flatMap(track => track.clips)
    })

    const scheduleMap = computed(() => {
        const map = new Map<number, Array<() => void>>()
        videoClipList.value.forEach((clip) => {
            const { timelineStart, id } = clip

            common.addFn(map, timelineStart, () => {
                const video = common.getVideoEl(id)
                if (!video || isDestroyed) return
                try {
                    video.currentTime = clip.inPoint
                    video.style.setProperty('opacity', '1')
                    if (playerState.isPlaying) {
                        video.play().catch(err => {
                            console.error('播放失败:', err)
                            common.pausePlayer()
                        })
                    }
                } catch (error) {
                    console.error('设置视频状态失败:', error)
                    common.pausePlayer()
                }
            })
            
            common.addFn(map, clip.getTimelineEnd(), () => {
                const video = common.getVideoEl(id)
                if (!video || isDestroyed) return
                try {
                    video.style.setProperty('opacity', '0')
                    video.pause()
                } catch (error) {
                    console.error('暂停视频失败:', error)
                }
            })
        })
        return map
    })

    const maxDuration = computed(() => {
        let time = 0
        Array.from(scheduleMap.value.keys()).forEach((v) => {
            time = Math.max(time, v)
        })
        return time
    })

    const currentTimeStr = computed(() => {
        return `${Math.floor(playerState.currentTime / 60).toString().padStart(2, '0')}:${Math.floor(playerState.currentTime % 60).toString().padStart(2, '0')}`
    })

    const maxTimeStr = computed(() => {
        return `${Math.floor(maxDuration.value / 60).toString().padStart(2, '0')}:${Math.floor(maxDuration.value % 60).toString().padStart(2, '0')}`
    })

    const lastTimeStr = computed(() => {
        return `${Math.floor(lastTime.value / 60).toString().padStart(2, '0')}:${Math.floor(lastTime.value % 60).toString().padStart(2, '0')}`
    })

    watch(() => playerState.currentTime, (newVal, oldVal) => {
        if (!playerState.showTimeDisplay) {
            lastTime.value = oldVal
        }
    })

    watchEffect(() => {
        if(maxDuration.value > 0) {
            bus.emit('closeLoading', 'video')
            onVolumnRangeInput()
        } else {
            bus.emit('showLoading', 'video', '正在加载视频')
        }
    })


    onMounted(() => {
        isDestroyed = false
        videoPanel.value = document.getElementById('videoPanel')!
        
        bus.on('syncTime', (time, play) => {
            if (isDestroyed || time === playerState.currentTime) return
            
            if (time > -1) {
                if (!playerState.showTimeDisplay) {
                    lastTime.value = playerState.currentTime
                }
                playerState.currentTime = time
            } else {
                common.pausePlayer()
            }
            console.log('onSyncTime, want to cursorTime:'+time+ ' ,is need to play:'+play)
            common.showTimeDisplay()
            
            if (play) {
                console.log('playfromcurrenttime')
                common.playPlayer()
            } else {
                console.log('cursorcurrenttime')
                common.cursorPlayer(playerState.currentTime)
            }
        })
        
        // 监听重置播放器事件
        bus.on('resetPlayer', () => {
            if (isDestroyed) return
            resetVideoStates()
        })
    })

    onUnmounted(() => {
        isDestroyed = true
        common.pausePlayer()
        
        // 清除定时器
        if (timeDisplayTimer !== null) {
            clearTimeout(timeDisplayTimer)
            timeDisplayTimer = null
        }
    })

    return {
        videoPanel,
        videos,
        videoClipList,
        playerState,
        maxDuration,
        currentTimeStr,
        maxTimeStr,
        lastTimeStr, // 导出上一次时间字符串

        onPlayBtnClick,
        onPlayerRangeInput,
        onPlayerRangeMouseUp,
        onPlayerRangeMouseMove,
        onPlayerRangeMouseLeave,
        onVolumnBtnClick,
        onVolumnRangeInput,
        onFullScreenBtnClick,
        onSubtitleBtnClick,
        resetVideoStates,
        getChapterName,
    }

    function resetVideoStates() {
        common.pausePlayer()
        playerState.currentTime = 0
        videos.value?.forEach(v => {
            try {
                v.currentTime = 0
                v.style.setProperty('opacity', '0')
            } catch (error) {
                console.error('重置视频状态失败:', error)
            }
        })
    }

    function onPlayBtnClick() {
        if (isDestroyed) return
        if (playerState.isPlaying) {
            common.pausePlayer()
        } else {
            if (playerState.currentTime >= maxDuration.value) {
                playerState.currentTime = 0
            }
            common.playPlayer()
        }
    }

    function onPlayerRangeInput(e: Event) {
        const target = e.target as HTMLInputElement;
        const seekTime = parseFloat(target.value);

        if (isNaN(seekTime)) return;
        console.log('onPlayerRangeInput', seekTime)
        common.showTimeDisplay()
        const current = playerState.currentTime =
            Math.max(0, Math.min(seekTime, maxDuration.value))
        bus.emit('syncTime', current)

        common.cursorPlayer(current)
    }

    function onPlayerRangeMouseUp() {
        console.log('mouse up on player range, auto play')
        if (playerState.currentTime < maxDuration.value) {
            common.playPlayer()
        }
    }

    function onPlayerRangeMouseMove(e: MouseEvent) {
        const target = e.target as HTMLInputElement;
        const rect = target.getBoundingClientRect()
        const percent = (e.clientX - rect.left) / rect.width
        playerState.hoverTime = percent * maxDuration.value
    }

    function onPlayerRangeMouseLeave() {
        playerState.hoverTime = NaN
    }

    function onVolumnBtnClick() {
        playerState.volumn = playerState.volumn ? 0 : 1
        onVolumnRangeInput()
    }

    function onVolumnRangeInput() {
        videos.value?.forEach(v => {
            v.volume = playerState.volumn
        })
    }

    function onFullScreenBtnClick() {
        if (document.fullscreenElement) {
            document.exitFullscreen()
        } else {
            videoPanel.value?.requestFullscreen()
        }
    }

    function onSubtitleBtnClick() {
        // 只有在字幕已完成的情况下才允许切换字幕状态
        if (playerState.hasSubtitle) {
            playerState.showSubtitle = !playerState.showSubtitle
            console.log('subtitle button clicked, show subtitle: ', playerState.showSubtitle)
        } else {
            // 字幕未完成时，提示用户
            bus.emit('message', '字幕尚未准备好', 'warning')
        }
    }

    function getChapterName(time: number) {
        const chapter = playerState.syllabus.find((item: { data: number; name: string }, index: number) => {
            const nextItem = playerState.syllabus[index + 1]
            return time >= item.data && (!nextItem || time < nextItem.data)
        })
        return chapter ? chapter.name : ''
    }
}