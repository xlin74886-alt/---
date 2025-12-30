<script setup lang="ts">

const modelValue = defineModel<boolean>({ required: false, default: undefined })

defineProps<{
    title: string
    description?: string
    titleCss?: string
}>()

const emit = defineEmits<{
    switch: [boolean]
}>()

</script>
<template>
    <div class="relative flex flex-col hover:bg-gray-700/20 transition-colors px-6">
        <div class="flex items-center justify-between py-2">
            <div class="flex flex-col" :class="[titleCss]">
                <h3 class="font-medium text-white">{{ title }}</h3>
                <p v-if="description" class="text-gray-400 text-xs">{{ description }}</p>
            </div>
            <div class="ml-auto flex items-center gap-2">
                <slot name="right" />
                <t-switch v-if="modelValue !== undefined"
                    v-model="modelValue" @change="emit('switch', modelValue)" />
            </div>
        </div>
        <slot name="bottom" />
    </div>
</template>