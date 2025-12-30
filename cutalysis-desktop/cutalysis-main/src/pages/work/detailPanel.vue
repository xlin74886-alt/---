<script lang="ts">
import Loading from '@/views/Loading.vue';
import useDetailPanel from './composables/useDetailPanel';
import StatusSymbol from '@/views/DetailTree/StatusSymbol.vue';
import { ref, useTemplateRef } from 'vue';
import useBaseGraph from './composables/useBaseGraph';
import useRag from './composables/useRag';
import dismiss from '@/assets/icons/topbar/dismiss.png'

export default {
    setup() {
        const tabIndex = ref(0)
        
        const tabList = [{
            name: '课程参数',
            path: 'entity'
        }, {
            name: '知识库',
            path: 'knowledge'
        }]

        return {
            tabList,
            tabIndex,
            ...useDetailPanel(tabIndex),
            ...useBaseGraph(tabIndex),
            ...useRag(),
            StatusSymbol,
            dismiss
        }
    },
    components: {
        Loading
    }
}

</script>

<template>
    <!-- right detail -->
    <div class="detailPanel w-full h-full bg-gray-900 flex flex-col relative border-l border-white/10 shrink-0"
        ref="detailPanel">
        <!-- item name -->
        <div class="flex shrink-0 bg-gray-950 h-9 gap-6">
            <t-tab :tab-list="tabList" v-model="tabIndex" @beforeClick="toBase" />
        </div>

        <div class="flex-1 w-full">
            <div v-if="tabIndex === 0" class="flex flex-col p-3 gap-3">
                <div class="flex items-center gap-2">
                    课程名：
                    <t-input v-model="detailValue.courseName"
                        placeholder="输入课程名称..."
                        css="w-full"
                        @blur="saveCourseName"
                        @enter="saveCourseName"
                    />
                </div>
                <t-card v-if="detailValue.tabPath" :model-value="true" :title-click="toVideoInfo">
                    <template #title>
                        <div class="flex items-baseline gap-2">
                            <div class="text-xs text-gray-400">正在观看</div>

                            <div class="flex items-center gap-2 cursor-pointer" @click.stop="toVideoInfo">
                                <div class="w-full truncate flx-1">{{ detailValue.tabName }}</div>
                            </div>
                        </div>
                    </template>
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center gap-2 shadow-gray-950 shadow-md p-2">
                            <t-button text="关联知识库" class="!h-7 mr-auto" color="linear-gradient(45deg, var(--color-blue-500), var(--color-purple-600))"
                                :disable="tree.status !== 'completed'" @click="connectKnowledge"/>
                            <t-button text="下载" class="!h-7" @click="openDownloadDialog"/>
                        </div>
                        <t-tree class="p-2" :node="tree" :level="0" :slot="StatusSymbol"
                            @endClick="toVideoInfoSub" />
                    </div>
                </t-card>
                <t-card v-if="detailValue.tabPath" :model-value="true" :title-click="toBase" title="知识库">
                    <div class="p-2">
                        <t-tree :node="knowledgeTree" :level="0" @endClick="openDisconnectDialog"/>
                        <div v-if="!knowledgeTree.nodes?.length" class="text-center text-gray-400 py-4">
                            暂无关联的知识
                        </div>
                    </div>
                </t-card>
                <router-view />
            </div>
            <div v-else class="relative w-full h-full">
                <div class="absolute left-2 top-2 right-2 bg-gray-800/95 rounded-md
                    border border-white/10 p-2 z-50">
                
                    <div class="flex items-center gap-2">
                        <t-icon-btn v-show="result" :icon="dismiss" @click="closeSearch"/>
                        <t-input v-model="search" placeholder="输入你的问题..."
                            class="flex-1" css="!w-full !h-7" @enter="aiSearch"/>
                        <t-button text="AI检索" @click="aiSearch"></t-button>
                    </div>
                    <img src="@/assets/icons/loading.svg" class="w-4 h-4 mt-2" v-if="loading">
                    <div v-html="result" class="prose dark:prose-invert [&:has(>*)]:mt-2 max-h-[60vh] overflow-y-auto"
                        ref="ragResult" @click="onAInResClick"></div>
                </div>
                <div class="w-full h-full" ref="graph"></div> 

            </div>
        </div>

        <t-dialog v-model="downloadDialog.value" title="下载" :width="400">
            <div class="p-4 gap-3 flex flex-col">
                <div class="flex items-center justify-between"
                    v-for="v, k in downloadDialog.items" :key="k">
                    <div>{{ `${v.name} (.${v.type})` }}</div>
                    <t-switch v-model="v.selected" :disabled="!v.completed" />
                </div>
            </div>
            <template #footer>
                <div class="flex justify-end gap-3">
                    <t-button text="取消" color="gray" @click="downloadDialog.value = false" />
                    <t-button text="下载" @click="download" />
                </div>
            </template>
        </t-dialog>
        <t-dialog v-model="disconnectDialog.value" title="解除关联" :width="400">
            <div class="p-4 gap-4">
                确定解除{{ `\n${disconnectDialog.path}\n` }}的知识库关联？
            </div>
            <template #footer>
                <div class="flex justify-end gap-3">
                    <t-button text="取消" color="gray" @click="disconnectDialog.value = false" />
                    <t-button text="解除关联" color="orangered" @click="disconnectKnowledge" />
                </div>
            </template>
        </t-dialog>
        <Loading lid="detail"/>
    </div>  
</template>

<style scoped>
</style>
