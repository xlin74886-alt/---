import { defineStore } from "pinia";
import { reactive, watch } from "vue";
import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import Track from "@/models/core/Entity/TrackEntity";
import Clip from "@/models/core/Entity/ClipEntity";
import { listen } from '@tauri-apps/api/event';
import { useBus } from "./useBus";
import type { TimelineEntity } from "@/models/core/Entity/TimelineEntity";
import type { MetaData } from "@/models/core/VO/WorkProjectVO";
import type { TimelinePO } from "@/models/core/PO/TimelinePO";
type Tid = string | number | Track
type Cid = string | Clip

export default defineStore('useTimeline', () => {
    const bus = useBus()

    const timeline: TimelineEntity = {
        videoUrlMap: new Map(),
        thumbnailMap: reactive(new Map()),
        trackList: reactive([]),

        insertTrack: function (z: number) {
            const track = new Track(z)
            timeline.trackList.push(track)
            common.updateTrackIndices()
            return track
        },
        deleteTrack: function (z: number): void {
            throw new Error("Function not implemented.");
        },
        getTrack: function (z: number) {
            return z < timeline.trackList.length
                ? timeline.trackList[z]
                : timeline.insertTrack(z)
        }
    }
    
    let isUpdating = false
    const common = {
        getTrack(tid: Tid, fn: (track: Track) => void) {
            let track: Track | undefined
            if (typeof tid === 'string') {
                track = timeline.trackList.find(v => v.id === tid)
            } else if (typeof tid === 'number') {
                track = timeline.getTrack(tid)
            } else {
                track = tid
            }
            if (track) fn(track)
        },
        getClip(clip: [Tid, Cid] | Clip, fn: (clip: Clip, track: Track) => void) {
            if (Array.isArray(clip)) {
                const [tid, cid] = clip
                common.getTrack(tid, (track) => {
                    const clip = track.clips.find(v => v.id === cid)
                    if (clip) fn(clip, track)
                })
            } else {
                const track = timeline.trackList.find(v => v.z === clip.z)
                if (track) fn(clip, track)
            }
        },
        generateThumbnails(path: string) {
            try {
                if (!timeline.thumbnailMap.has(path)) {
                    console.log('generateThumbnails', path)
                    // 初始化空数组
                    timeline.thumbnailMap.set(path, [])
                    
                    // 调用后端开始生成缩略图
                    invoke('generate_thumbnails', { path })
                        .then(() => {
                            console.log('缩略图生成请求已发送');
                        })
                        .catch(error => {
                            console.error('生成缩略图失败:', error);
                            timeline.thumbnailMap.set(path, []);
                        });
                } else {
                    console.log('thumbnail already exists', path)
                }
            } catch (error) {
                console.error('生成缩略图失败:', error);
                if (!timeline.thumbnailMap.has(path)) {
                    timeline.thumbnailMap.set(path, []);
                }
            }
        },
        updateTrackIndices() {
            if (isUpdating) return
            isUpdating = true
    
            try {
                timeline.trackList.forEach((track, index) => {
                    if (track.z !== index) {
                        track.z = index
                        track.clips.forEach(clip => clip.z = index)
                    }
                })
                const newTrackList = [...timeline.trackList]
                timeline.trackList.splice(0, timeline.trackList.length, ...newTrackList)
            } finally {
                isUpdating = false
            }
        }
    }    
    
    watch(timeline.trackList, common.updateTrackIndices, { deep: true })

    listen<{path: string, thumbnails: string[]}>('thumbnail_batch', (event) => {
        const { path, thumbnails: newThumbnails } = event.payload;
        if (!timeline.thumbnailMap.has(path)) {
            timeline.thumbnailMap.set(path, []);
        }
        
        if (newThumbnails) {
            const thumbnails = timeline.thumbnailMap.get(path)!;
            
            thumbnails.push(...newThumbnails)
            
            timeline.thumbnailMap.set(path, thumbnails);
        }
    })

    bus.on('setLinePanel', (bool) => {
        console.log('useTimelineStoreSetLinePanel, ', bool)
        if(bool) {
            console.log('setLinePanel', timeline.videoUrlMap, timeline.thumbnailMap)
            timeline.videoUrlMap.forEach((_, k) => {
                if(!timeline.thumbnailMap.has(k)) {
                    common.generateThumbnails(k)
                }
            })
        }
    }, { memory: true, detached: true })

    return {
        trackList: timeline.trackList,
        thumbnail: timeline.thumbnailMap,

        getVideoUrl,
        setClipAttr,
        getClipAttr,
        insertTrack: timeline.insertTrack,
        addClipToTrack,
        splitClipOnTrack,
        moveClipToTrack,
        deleteClipOnTrack,
        getTimelineStorage,
        releaseResources,
        resetTimeline,
        resetTimelineFromStorage,
    }

    function getVideoUrl(path: string) {
        if (timeline.videoUrlMap.has(path)) {
            return timeline.videoUrlMap.get(path)!;
        }
        const url = convertFileSrc(path)
        timeline.videoUrlMap.set(path, url);
        return url;
    }

    function setClipAttr<T extends 'subtitle'>(
        path: string, attr: T, value: Clip[T]
    ) {
        timeline.trackList.forEach(track => 
            track.clips.forEach(clip => clip.metaData.path === path
                && (clip[attr] = value)
            )
        )
    }

    function getClipAttr<T extends 'subtitle'>(
        path: string, attr: T
    ): Clip[T] {
        timeline.trackList.forEach(track => 
            track.clips.forEach(clip => {
                if (clip.metaData.path === path && clip[attr]) {
                    return clip[attr]
                }
            })
        )
        return undefined
    }

    async function addClipToTrack(metaData: MetaData, timelineStart: number, z = 0): Promise<Clip> {
        const track = timeline.getTrack(z)
        const url = await getVideoUrl(metaData.path)
        const clip = new Clip(z, url, metaData)
        clip.move(timelineStart)
        track.insertClip(clip)
        if (bus.last('setLinePanel')[0]) {
            common.generateThumbnails(metaData.path)
        }
        return clip;
    }

    function splitClipOnTrack(clip: [Tid, Cid] | Clip, time: number) {
        common.getClip(clip, async (clip, track) => {
            track.splitClip(clip, time)
        })
    }

    async function moveClipToTrack(
        clip: Clip | [Tid, Cid],
        targetTrackId: string,
        newStart: number
    ) {
        await common.getClip(clip, async (movingClip, sourceTrack) => {
            sourceTrack.deleteClip(movingClip)
            movingClip.move(newStart)
            await common.getTrack(targetTrackId, (targetTrack) => {
                targetTrack.insertClip(movingClip)
            })
            common.updateTrackIndices()
        })
    }

    function deleteClipOnTrack(clip: Clip | [string, string]) {
        common.getClip(clip, async (targetClip, track) => {
           track.deleteClip(targetClip)
        })
    }

    function getTimelineStorage(): TimelinePO {
        return {
            trackList: timeline.trackList.map(track => track.toStorage())
        }
    }

    function resetTimelineFromStorage(storage: TimelinePO) {
        resetTimeline()

        for (const trackStorage of storage.trackList) {
            const urls = Track.getUrls(trackStorage, getVideoUrl)
            const track = new Track(trackStorage, urls)
            timeline.trackList.push(track)
            if (bus.last('setLinePanel')[0]) {
                track.clips.forEach(clip => {
                    common.generateThumbnails(clip.metaData.path)
                })
            }
        }
        common.updateTrackIndices()
    }

    function releaseResources() {
        for (const url of timeline.videoUrlMap.values()) {
            URL.revokeObjectURL(url)
        }
        resetTimeline()
    }

    function resetTimeline() {
        timeline.trackList.splice(0, timeline.trackList.length)
        timeline.videoUrlMap.clear()
        timeline.thumbnailMap.clear()
    }
})