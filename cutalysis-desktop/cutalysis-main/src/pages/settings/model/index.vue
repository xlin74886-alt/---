<script setup lang="ts">
import { SettingType, type SettingVO } from '@/models/core/VO/SettingVO'
import { reactive, ref } from 'vue'
import SettingPage from '@/views/Setting/SettingPage.vue'
import SettingItemContainer from '@/views/Setting/SettingItemContainer.vue'
import type { DetailTreeNodeVO } from '@/models/core/VO/DetailTreeVO'

// 模型配置
const modelConfig = ref({
    selectedModel: 'qwen3',
    ollamaHost: 'http://localhost:11434',
    apiKey: 'sk-************************'
})

// 编辑状态
const isEditing = ref(false)

// 临时编辑数据
const editData = ref({
    ollamaHost: modelConfig.value.ollamaHost,
    apiKey: modelConfig.value.apiKey
})

// 切换模型
const changeModel = () => {
    // 这里可以打开模型选择对话框
    console.log('切换模型')
}

// 测试连接
const testConnection = () => {
    console.log('测试连接')
}

const setting = reactive<SettingVO>({
    title: '大语言模型',
    description: '配置大语言模型和API设置',
    groups: [
        {
            title: '默认模型配置',
            active: true,
            items: [
                {
                    title: '默认模型',
                    type: SettingType.SELECT,
                    value: modelConfig.value.selectedModel,
                    options: ['qwen3', 'deepseek-chat'],
                    active: true
                },
                {
                    title: '模型状态',
                    type: SettingType.CUSTOM,
                    active: true
                }
            ]
        },
        {
            title: '自定义模型配置',
            active: true,
            items: [
                {
                    title: 'Ollama Host',
                    type: SettingType.TEXT,
                    value: modelConfig.value.ollamaHost,
                    switchValue: false,
                    active: true,
                },
                {
                    title: 'DeepSeek API Key',
                    type: SettingType.TEXT,
                    value: modelConfig.value.apiKey,
                    switchValue: false,
                    active: true,
                },
            ]
        },
    ]
})

const defaultStatus = reactive<DetailTreeNodeVO>({
    name: '全部模型',
    status: 'pending',
    nodes: [{
        name: 'DeepSeek',
        status: 'pending'
    }, {
        name: 'qwen3',
        status: 'pending'
    }]
})
</script>

<template>
    <SettingPage :setting="setting">
        <template #custom-模型状态="{ item }">
            <SettingItemContainer titleCss="self-start !h-8 leading-8"
                :title="item.title" :description="item.description">
                <template #right>
                    <t-tree :node="defaultStatus" :level="0" class="!w-80 border border-white/10 rounded-md overflow-clip" >
                        <template #node-全部模型="{ status }">
                            <t-button text="测试连接" @click.stop="testConnection" class="!h-7 ml-auto" />
                        </template>
                    </t-tree>
                </template>
            </SettingItemContainer>
        </template>
    </SettingPage>
</template>