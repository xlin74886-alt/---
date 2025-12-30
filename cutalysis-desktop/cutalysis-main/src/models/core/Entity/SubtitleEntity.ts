import json2vttUrl from "@/utils/json2vttUrl"
import { path2ArrayBuffer } from "@/utils/path2ArrayBuffer"
import gUUID from "@/utils/uuid"
import { getVideoExist, postVideoUpload, getVideoSubtitle } from "@/service/videoService"
import { path2name } from "@/utils/path2name"
import json2vttStr from "@/utils/json2vttStr"
import type { SubtitleDTO, SubtitleSegment } from "../DTO/VideoServiceDTO"

export class SubtitleEntity implements SubtitleDTO {
    isShow: boolean
    url: string = ''
    transcript: SubtitleDTO['transcript'] = {
        text: '',
        segments: []
    }

    static async getVideoSubtitle(path: string) {
        try {
            let name = path2name(path)
            const exist = await getVideoExist(name)
            if (!exist.data.exist) {
                const content = await path2ArrayBuffer(path)
                const file = new File([content], name || (gUUID() + '.mp4'),
                    { type: 'video/mp4' })
                const upload = await postVideoUpload(file)
                if (upload.code === 200) {
                    name = upload.data.filename
                } else {
                    throw new Error('上传处理失败。')
                }
            }
            const subtitle = await getVideoSubtitle(name)
            return new SubtitleEntity(subtitle.data)
        } catch (error) {
            console.error('生成字幕失败，' + error)
            return null
        }
    }
    
    constructor(dto?: SubtitleDTO) {
        this.isShow = false
        if (dto) {
            // 确保dto对象的类型与定义一致，防止后端传参不规范导致前端报错
            // 1. transcript 必须存在且为对象
            if (typeof dto.transcript !== 'object' || dto.transcript === null) {
                dto.transcript = { text: '', segments: [] }
            }
            // 2. segments 必须为数组
            if (!Array.isArray(dto.transcript.segments)) {
                dto.transcript.segments = []
            }
            // 3. segments 内部每个元素都要有 text, start, end, translate 字段
            dto.transcript.segments = dto.transcript.segments.map(seg => {
                return {
                    text: typeof seg.text === 'string' ? seg.text : '',
                    start: typeof seg.start === 'string' ? parseInt(seg.start) : seg.start,
                    end: typeof seg.end === 'string' ? parseInt(seg.end) : seg.end,
                    translate: typeof seg.translate === 'string' ? seg.translate : ''
                }
            })
            // 4. text 字段必须为字符串
            if (typeof dto.transcript.text !== 'string') {
                dto.transcript.text = ''
            }
            this.transcript = dto.transcript
        }
    }

    getSegment(index: number) {
        if (index >= 0 && index < this.transcript.segments.length) {
            return this.transcript.segments[index]
        }
        return null
    }

    setText(index: number, text: string) {
        const segment = this.getSegment(index)
        if (segment) {
            segment.text = text
            this.transcript.text = this.transcript.segments
                .map(segment => segment.text)
                .join(' ')
        }
    }

    insertSegment(index: number, segment: SubtitleSegment) {
        this.transcript.segments.splice(index, 0, segment)
    }

    setTranslate(index: number, translate: string) {
        const segment = this.getSegment(index)
        if (segment) {
            segment.translate = translate
        }
    }

    setTimeRange(index: number | SubtitleSegment, start: number, end: number) {
        const segment = typeof index === 'number' ? this.getSegment(index) : index
        if (segment) {
            if (start >= 0 && end > start) {
                const oldStart = segment.start
                const precision = 100
                segment.start = Math.round(start * precision) / precision
                segment.end = Math.round(end * precision) / precision
                
                if (oldStart !== segment.start) {
                    this.transcript.segments.sort((a, b) => a.start - b.start)
                }
            }
        }
    }

    toDTO(): SubtitleDTO {
        return {
            transcript: {
                text: this.transcript.text,
                segments: this.transcript.segments.map(segment => ({
                    ...segment
                }))
            }
        }
    }

    getUrl() {
        if (!this.url) {
            this.url = json2vttUrl(this.toDTO())
        }
        return this.url
    }

    getVttStr() {
        return json2vttStr(this.toDTO())
    }

    removeUrl() {
        if (this.url) {
            URL.revokeObjectURL(this.url)
            this.url = ''
        }
    }
}