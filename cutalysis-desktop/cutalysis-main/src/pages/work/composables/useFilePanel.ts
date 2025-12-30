import { onUnmounted, reactive, ref, watch } from "vue"
import { open } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import gUUID from "@/utils/uuid";
import { useBus } from "@/store/useBus";
import duration2s from "@/utils/duration2s";
import useProjectManager from "@/store/useCourseStore";
import type { MetaDataVO } from "@/models/core/VO/WorkProjectVO";
import useTabStore from "@/store/useTabStore";

export default function useFilePanel(setLinePanel: Function) {
    // store and hooks
    const bus = useBus()
    const pm = useProjectManager()
    const fileList = reactive<MetaDataVO[]>([])
    const tabStore = useTabStore()
    
    // dom ref
    const filesPanel = ref<HTMLElement>()
    const fileOverlay = ref<HTMLElement>()

    // native value
    const fileTabList = [{
        name: '文件',
        path: ''
    }, {
        name: '素材',
        path: ''
    }]
    const fileTabIndex = ref(0)

    // vue value
    const isMediaDrag = ref(false)

    // function
    
    // life loop
    watch(() => pm.updatedSignal, async () => {
        fileList.splice(0, fileList.length, ...(await pm.getFileList()))
        console.log('watch updatedSignal fileList', fileList, await pm.getFileList())
    }, { immediate: true })

    onUnmounted(() => {
        if(fileList.length) {
            pm.updateFileList(fileList)
        }
    })

    return {
        fileList,
        fileTabList,
        fileTabIndex,
        fileOverlay,
        filesPanel,

        isMediaDrag,

        importMedia,
        onMediaDropDel,
        onTabChange
    }

    async function importMedia() {
        try {
            const selected = await open({
                multiple: true,
                filters:[{
                    name: '媒体',
                    extensions: ['mp4'],
                }],
                title: '导入媒体'
            })
            if (!selected) {
                return
            }
            bus.emit('showLoading', 'files', '导入中')
            const filePaths = Array.isArray(selected) ? selected : [selected]
            // console.log(filePaths)
            const imported = []
            let hasMoreThen30 = false
            for (const i in filePaths) {
                if (fileList.some(vv => vv.path === filePaths[i])) {
                    imported.push(filePaths[i])
                    continue
                }
                const [duration, fps, aspect]  = await invoke('get_media_duration', {
                    path: filePaths[i]
                }) as [string, number, number]

                console.log(duration, fps, aspect)

                if (parseInt(duration.slice(0, 2)) >= 30) {
                    hasMoreThen30 = true
                    continue
                }

                fileList.push(
                    {
                        path: filePaths[i],
                        name: filePaths[i].replace(/.+\\/g, ''),
                        durationStr: duration,
                        duration: duration2s(duration),
                        id: gUUID(),
                        thumbnail: 'data:image/jpeg;base64,' + await invoke('get_thumbnail_base64', {
                            path: filePaths[i]
                        }),
                        fps: fps,
                        aspect: aspect
                    }
                )
            }

            pm.updateFileList(fileList)

            if (hasMoreThen30) {
                alert('不能导入大于30分钟的视频')
            }
        } catch(e) {
            console.error(e)
            alert('导入失败')
        } finally {
            bus.emit('closeLoading', 'files')
        }
    }

    function onMediaDropDel(e: DragEvent){
        const path = e.dataTransfer?.getData('text')
        e.dataTransfer?.clearData()
        bus.on('deleteMedia', async () => {
            if (tabStore.getTab()?.path === path) {
                await tabStore.closeTab(tabStore.videoTabIndex, setLinePanel)
            }
            const list = await pm.getFileList()
            console.log(list)
            list.splice(
                list.findIndex(v => v.path === path),  1
            )
            console.log(list)
            await pm.updateFileList(list)
        }, { once: true })
    }

    function onTabChange(index: number, path: string) {
        console.log(index, path)
    }
}