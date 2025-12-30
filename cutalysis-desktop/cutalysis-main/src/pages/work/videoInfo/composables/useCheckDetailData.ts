import type { LoadingId } from "@/models/common/Ids";
import type { ServiceResponse } from "@/models/core/DTO/ServiceResponse";
import type { DetailTaskResultDTO } from "@/models/core/DTO/VideoServiceDTO";
import { getVideoTaskResult } from "@/service/videoService";
import { getVideoTaskStatus } from "@/service/videoService";
import { useBus } from "@/store/useBus";
import useTabStore from "@/store/useTabStore";
import { nextTick, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";

const zhMap: Record<keyof DetailTaskResultDTO, string> = {
    subtitle: '字幕',
    summary: '思维导图',
    extract: '知识图谱',
    syllabus: '章节大纲',
    ppt: 'PPT'
}

export default function useCheckDetailData<T extends keyof DetailTaskResultDTO> (
    key: T,
    loadingId: LoadingId = 'videoInfo',
    loadRemoteDetail?: (filename: string) => ServiceResponse<DetailTaskResultDTO[T]>
) {
    const { videoName, taskId } = useRoute().query
    const bus = useBus()
    const tabStore = useTabStore()

    let isUnmounted = false
    const common = {
        async checkRemoteStatus(id: string, resolve: (value: DetailTaskResultDTO[T]) => void) {
            const _status = await common.getStatus(id)
            if (_status === 'completed') {
                resolve(await common.getResult(id))
            } else {
                if (!isUnmounted) {
                    new Promise(resolve => setTimeout(resolve, 2000))
                        .then(() => common.checkRemoteStatus(id, resolve))
                }
            }
        },
        async getStatus(id: string) {
            return (await getVideoTaskStatus(id)).data.status[key]
        },
        async getResult(id: string) {
            return (await getVideoTaskResult(id)).data[key]
        }

    }

    onBeforeUnmount(() => {
        isUnmounted = true
    })

    return {
        checkDetailData
    }

    async function checkDetailData() {
        const name = videoName as string
        const id = taskId as string|null

        return new Promise<DetailTaskResultDTO[T]|undefined> (async (resolve) => {
            try {
                if (id && (await common.getStatus(id)) !== 'completed') {
                    bus.emit('showLoading', loadingId, zhMap[key] + '生成中，请稍等')
        
                    common.checkRemoteStatus(id, resolve)
                } else {
                    bus.emit('showLoading', loadingId, '正在加载' + zhMap[key])
        
                    const res = (await tabStore.getTabDetail())?.[key]
                    if (res) {
                        resolve(res)
                    } else if (loadRemoteDetail) {
                        resolve((await loadRemoteDetail(name)).data)
                    }
                    resolve(undefined)
                }
            } catch (error) {
                console.error(`加载${zhMap[key]}失败:`, error)
                bus.emit('message', `加载${zhMap[key]}失败:`, 'error')
                resolve(undefined)
            }
        })
        .finally(() => {
            nextTick(() => {
                bus.emit('closeLoading', loadingId)
            })
        })
    }
}  