import { http, baseURL } from "./http"
import type { ServiceResponse } from "@/models/core/DTO/ServiceResponse"
import type { DetailTaskResultDTO, DetailTaskStatusDTO, ExistDTO, ExtractDTO, PPTDTO, ProcessDTO, SubtitleDTO, SubtitleTranslateDTO, SummaryDTO, SyllabusDTO, UploadDTO } from "@/models/core/DTO/VideoServiceDTO"

// video upload and task
export function getVideoExist(filename: string): ServiceResponse<ExistDTO>{
    return http.get('/exist', { params: { filename } })
}

export function postProcessVideo(file: File, uuid: string): ServiceResponse<ProcessDTO> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('uuid', uuid)
    return http.post('/process_video', formData)
}

export function getVideoTaskStatus(task_id: string): ServiceResponse<DetailTaskStatusDTO> {
    return http.get('/task_status/' + task_id)
}

export function getVideoTaskResult(task_id: string): ServiceResponse<DetailTaskResultDTO> {
    return http.get('/task_result/' + task_id)
}

// model video generate
export function postVideoUpload(file: File): ServiceResponse<UploadDTO> {
    const formData = new FormData()
    formData.append('file', file)
    return http.post('/upload', formData)
}

export function getVideoSubtitle(filename: string): ServiceResponse<SubtitleDTO> {
    return http.get('/subtitle', { params: { filename } })
}

export function postVideoSubtitleTranslate(language: string, data: SubtitleTranslateDTO, filename?: string): ServiceResponse<SubtitleTranslateDTO> {
    return http.post('/translate', { language, data, filename })
}

export function getVideoSummary(filename: string): ServiceResponse<SummaryDTO> {
    return http.get('/summary', { params: { filename } })
}

export function getVideoExtract(filename: string): ServiceResponse<ExtractDTO> {
    return http.get('/extract', { params: { filename } })
}

export function getVideoSyllabus(filename: string): ServiceResponse<SyllabusDTO> {
    return http.get('/syllabus', { params: { filename } })
}

export function postVideoGeneratePPT(filename: string): ServiceResponse<PPTDTO> {
    return http.post('/generate_ppt', { params: { filename } })
}

export function getVideoDownloadPPTUrl(url: string): string {
    return baseURL + url
}