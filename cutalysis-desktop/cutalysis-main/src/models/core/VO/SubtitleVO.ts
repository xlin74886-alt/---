import type { SubtitleEntity } from "../Entity/SubtitleEntity"

export interface SubtitleVO {
    editingTextIndex: number
    editingTranslateIndex: number
    translatingIndex: number
    value: SubtitleEntity
}