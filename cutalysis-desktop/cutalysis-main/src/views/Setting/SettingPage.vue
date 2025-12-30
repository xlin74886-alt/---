<script setup lang="ts">
import { type SettingItemVO, type SettingVO, SettingType } from '@/models/core/VO/SettingVO'
import chevron from '@/assets/icons/topbar/chevron.png'
import SettingItemContainer from './SettingItemContainer.vue'

defineProps<{
    setting: SettingVO
}>()

defineSlots<{
    [key: `custom-${string}`]: (props: { item: SettingItemVO }) => any
}>()
</script>
<template>
    <div class="h-full overflow-y-auto p-8">
        <div class="max-w-2xl mx-auto space-y-12">
            <div>
                <h1 class="text-2xl font-bold text-white">{{ setting.title }}</h1>
                <p class="text-gray-400 mt-2">{{ setting.description }}</p>
            </div>

            <template v-for="group in setting.groups" :key="group.title">
                <h2 class="text-lg font-medium text-white mb-2">{{ group.title }}</h2>
                <div class="bg-gray-800 rounded-lg shadow-sm border border-gray-700">
                    <template v-for="item in group.items" :key="item.title">
                        <SettingItemContainer v-if="item.type === SettingType.LINK"
                            :title="item.title" :description="item.description"
                            class="cursor-pointer"
                        >
                            <template #right>
                                <t-icon-btn :icon="chevron" css="-rotate-90" />
                                <t-ripple />
                            </template>
                        </SettingItemContainer>

                        <slot v-else-if="item.type === SettingType.CUSTOM"
                            :name="`custom-${item.title}`" :item="item"
                        />
                        <SettingItemContainer v-else-if="item.type === SettingType.SWITCH"
                            :title="item.title"
                            :description="item.description"
                            v-model="item.switchValue"
                            @switch="item.switchCallback"
                        />
                        <SettingItemContainer v-else
                            :title="item.title"
                            :description="item.description"
                            :modelValue="item.switchValue"
                            @update:model-value="item.switchCallback"
                        >
                            <template #right>
                                <template v-if="item.type === SettingType.TEXT">
                                    <t-input v-model="item.value" @blur="" @enter=""
                                        :css="item.switchValue === undefined ? 'w-76' : 'w-63'" />
                                </template>
                                <template v-else-if="item.type === SettingType.SELECT">
                                    <t-select v-model="item.value"
                                        class="justify-between"
                                        :css="item.switchValue === undefined ? '!w-80' : '!w-67'"
                                        :options="item.options" @change="" />
                                </template>
                                <template v-else-if="item.type === SettingType.AVATAR">
                                    <div class="flex items-center gap-2">
                                        <img :src="item.value" class="w-12 h-12 rounded-full" />
                                        <t-button text="修改" />
                                    </div>
                                </template>
                            </template>
                        </SettingItemContainer>
                    </template>
                </div>
            </template>
        </div>
    </div>
</template>