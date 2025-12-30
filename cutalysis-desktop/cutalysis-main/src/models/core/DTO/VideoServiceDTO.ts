export interface DetailTaskStatusDTO {
    status: {
        [key in keyof DetailTaskResultDTO]: DetailStatus
    }
}

export interface DetailTaskResultDTO {
    subtitle: SubtitleDTO
    summary: SummaryDTO
    extract: ExtractDTO
    syllabus: SyllabusDTO
    ppt: PPTDTO
}

export interface ExistDTO {
    exist: boolean
    task_id?: string
}

export interface UploadDTO {
    filename: string
}

export interface ProcessDTO {
    task_id: string
    filename: string
}

export type SummaryDTO = string

export interface ExtractDTO {
    nodes: ExtractNode[]
    links: ExtractLink[]
    categories: ExtractCategory[]
}

export type SyllabusDTO = string

export interface SubtitleDTO {
    transcript: {
        text: string
        segments: SubtitleSegment[]
    }
}

export interface SubtitleTranslateDTO {
    [key: string]: string
}

export type PPTDTO = string

export type DetailStatus = 'pending' | 'processing' | 'completed'

export interface SubtitleSegment {
    text: string
    start: number
    end: number
    translate: string
}

export interface ExtractNode {
    id: string
    name: string
    symbolSize: number
    category: string|number
}

export interface ExtractLink {
    source: string
    target: string
    value: number
    title: string
    time: number
    relation: "前后置关系" | "父子关系" | "关联关系"
}

export interface ExtractCategory {
    name: string
}