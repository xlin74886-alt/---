import type { TimelinePO } from "../PO/TimelinePO"
import type Track from "./TrackEntity"

export interface TimelineEntity extends TimelinePO {
    videoUrlMap: Map<string, string>
    thumbnailMap: Map<string, string[]>
    trackList: Track[]

    insertTrack(z: number): Track
    deleteTrack(z: number): void
    getTrack(z: number): Track
    
}

