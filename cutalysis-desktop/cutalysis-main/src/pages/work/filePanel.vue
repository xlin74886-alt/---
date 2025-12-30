<script lang="ts">
import Loading from '@/views/Loading.vue';
import useFilePanel from './composables/useFilePanel'

export default {
    setup(props) {
        console.log(props.setLinePanel)
        return {
            ...useFilePanel(props.setLinePanel!),
        }
    },
    props: {
        isFileDrag: Boolean,
        setLinePanel: Function
    },
    components: {
        Loading,
    }
}
</script>

<template>
    <!-- 左侧文件区 -->
    <div class="filesPanel flex-1 w-full min-h-36 bg-gray-900 flex flex-col relative border-t border-white/10 shrink-0"
        ref="filesPanel">
        <!-- 媒体库标签 -->
        <t-tab class="bg-gray-950"
            :tabList="fileTabList" v-model="fileTabIndex" @change="onTabChange" >
            <t-button
                :text="isFileDrag ? '删除' : '导入'"
                :color="isFileDrag ? 'red' : 'forestgreen'"
                class="!h-7 ml-auto self-center impdel"
                @click="importMedia"
                @drop="onMediaDropDel"
            ></t-button>
        </t-tab>

        <!-- 媒体列表 -->
        <div v-show="fileList.length"
            class="flex-1 overflow-y-auto p-4 flex flex-wrap gap-4 relative"
        >
            <div v-for="v, k in fileList"
                class="w-24 cursor-pointer tmedia"
                :data="v.path"
                draggable="true"
                :title="`${v.name}
${v.durationStr}`"
            >
                <div class="rounded-md bg-gray-950 aspect-video w-24 pointer-events-none">
                    <img :src="v.thumbnail" class="rounded-md w-full h-full object-contain select-none">
                </div>
                <div class="w-full text-center text-sm text-gray-300 truncate select-none">
                    {{ v.name }}
                </div>
            </div>

        </div>

        <div v-show="!fileList.length" class="flex items-center justify-center w-full h-full text-gray-200">
            导入的媒体将在这里显示
        </div>
        <Loading lid="files"/>
    </div>     
</template>

<style scoped>
</style>
