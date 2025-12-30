import gUUID from "@/utils/uuid"
import Clip from "./ClipEntity"
import type { TrackPO } from "../PO/TimelinePO"

export default class TrackEntity {
    readonly id: string
    clips: Clip[] = []
    timelineEnd: number = 0
    z: number

    static getUrls(storage: TrackPO, getUrl: (path: string) => string) {
        const urls: string[] = []
        for (const clip of storage.clips) {
            urls.push(getUrl(clip.metaData.path))
        }
        return urls
    }

    constructor(storage: TrackPO, urls: string[]);
    constructor(z: number); 
    constructor(storageOrZ: TrackPO | number, urls?: string[]) {
        this.id = gUUID()
        if (typeof storageOrZ === 'number') {
            this.z = storageOrZ
        } else {
            this.z = storageOrZ.z
            this.clips = storageOrZ.clips.map((clipStorage, index) =>
                new Clip(clipStorage, urls![index])
            )
            this.updateTimelineEnd()
        }
    }

    getClip(id: string) {
        return this.clips.find(c => c.id === id)
    }

    insertClip(clip: Clip) {
        clip.z = this.z
        const index = this.clips.findIndex(c => c.timelineStart > clip.timelineStart)
        this.clips.splice(index > -1 ? index : this.clips.length, 0, clip)
        this.updateTimelineEnd()
    }

    deleteClip(clip: Clip) {
        const index = this.clips.findIndex(c => c.id === clip.id)
        if (index !== -1) {
            this.clips.splice(index, 1)
        }
        this.updateTimelineEnd()
    }

    splitClip(clip: Clip, time: number) {
        const newClip = clip.split(time)
        if (newClip) {
            this.insertClip(newClip)
        }
    }

    toStorage(): TrackPO {
        return {
            z: this.z,
            clips: this.clips.map(c => c.toStorage())
        }
    }

    updateTimelineEnd() {
        this.timelineEnd = this.clips.reduce((max, clip) => Math.max(max, clip.getTimelineEnd()), 0)
    }
}