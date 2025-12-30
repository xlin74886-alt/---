import gUUID from "@/utils/uuid"
import type { SubtitleDTO } from "../DTO/VideoServiceDTO"
import type { MetaData } from "../VO/WorkProjectVO"
import type { ClipPO } from "../PO/TimelinePO"
import { SubtitleEntity } from "./SubtitleEntity"

export default class ClipEntity {
    readonly id: string
    readonly url: string
    z: number
    metaData: MetaData
    timelineStart: number
    inPoint: number
    outPoint: number
    subtitle?: SubtitleEntity
    
    constructor(storage: ClipPO, url: string);
    constructor(z: number, url: string, metaData: MetaData); 
    constructor(storageOrZ: ClipPO | number, url: string, metaData?: MetaData, subtitle?: SubtitleDTO) {
        this.id = gUUID()
        if (typeof storageOrZ === 'number') {
            this.z = storageOrZ
            this.url = url
            this.metaData = metaData!
            this.timelineStart = 0
            this.inPoint = 0
            this.outPoint = this.metaData.duration
        } else {
            this.z = storageOrZ.z
            this.url = url
            this.metaData = storageOrZ.metaData
            this.timelineStart = storageOrZ.timelineStart
            this.inPoint = storageOrZ.inPoint
            this.outPoint = storageOrZ.outPoint
        }
        if (subtitle) {
            this.subtitle = new SubtitleEntity(subtitle)
            this.subtitle.getUrl()
        }
    }

    setTrim(inPoint: number, outPoint: number) {
        if (inPoint < 0 || outPoint > this.metaData.duration) {
            throw Error('inPoint less than 0 or outPoint over then duration')
        }
        if (inPoint >= outPoint) {
            throw Error('inPoint over equal than outPoint')
        }
        this.inPoint = inPoint
        this.outPoint = outPoint
    }

    split(time: number) {
        if(time - this.timelineStart < 0.2 ||
            this.getTimelineEnd() - time < 0.2) {
            return
        }
        const splitPoint = time - this.timelineStart + this.inPoint
        const newClip = new ClipEntity(this.z, this.url, this.metaData)
        newClip.move(time)
        newClip.setTrim(splitPoint, this.outPoint)
        this.setTrim(this.inPoint, splitPoint)
        return newClip
    }

    move(time: number) {
        this.timelineStart = time
    }

    toStorage(): ClipPO {
        return {
            z: this.z,
            metaData: this.metaData,
            timelineStart: this.timelineStart,
            inPoint: this.inPoint,
            outPoint: this.outPoint,
        }
    }

    getTimelineEnd() {
        return this.timelineStart + this.outPoint - this.inPoint
    }
}