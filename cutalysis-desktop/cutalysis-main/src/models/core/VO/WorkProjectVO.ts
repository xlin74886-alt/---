import type { ExtractDTO, SubtitleDTO } from "../DTO/VideoServiceDTO"
import type { DetailPO } from "../PO/DetailPO"
import type { TimelinePO } from "../PO/TimelinePO"

export interface WorkProjectVO {
    videoList: WorkVideoVO[]
    knowledge: WorkKnowledgeVO
}

export interface WorkVideoVO {
    path: string
    tabUI: TabVO
    mediaDataUI: MetaDataVO
    timeline: TimelinePO
    detail: DetailPO
}

export interface WorkKnowledgeVO {
    id: string
    list: WorkKnowledge[]
}

export interface WorkKnowledge {
    path: string
    subtitle: SubtitleDTO
    extract: ExtractDTO
}

export interface TabVO {
    name: string
    path: string
    using: boolean
}

export interface MetaDataVO extends MetaData {
    id: string
    thumbnail: string
    durationStr: string
}

export interface MetaData {
    name: string
    duration: number
    path: string
    fps: number
    aspect: number
}