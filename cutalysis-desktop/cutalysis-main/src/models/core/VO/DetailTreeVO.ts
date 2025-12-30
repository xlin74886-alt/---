import type { DetailStatus } from "../DTO/VideoServiceDTO"

export interface DetailTreeNodeVO {
    name: string
    status: DetailStatus
    data?: [number, number]
    nodes?: DetailTreeNodeVO[]
}

