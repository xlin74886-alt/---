import type { MetaData } from "../VO/WorkProjectVO"

export interface TimelinePO {
    trackList: TrackPO[]
}

export interface TrackPO {
    z: number
    clips: ClipPO[]
}

export interface ClipPO {
    z: number
    metaData: MetaData
    timelineStart: number
    inPoint: number
    outPoint: number
}