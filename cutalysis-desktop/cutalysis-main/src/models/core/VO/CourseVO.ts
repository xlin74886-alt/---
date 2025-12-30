import type { WorkProjectVO } from "./WorkProjectVO"

export interface CourseVO {
    id: string
    name: string
    favorite: boolean
    time: string
    project: WorkProjectVO
    thumbnail: string
}