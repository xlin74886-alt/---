<template>
    <div class="relative overflow-hidden rounded-md shrink-0 min-w-4 group/icon-btn"
        :class="[
            bgCss,
            disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            selected ? 'bg-white/20' : ''
        ]"
    >
        <t-ripple v-if="!disabled">    
            <div class="absolute z-10 w-full h-full rounded-b-md transition-colors duration-300"
                :class="[
                    bgCss,
                    !disabled && !selected ? 'group-hover/icon-btn:bg-white/10' : ''
                ]"
            ></div>
        </t-ripple>

        <div class="relative z-20 text-white gap-2 flex justify-center items-center select-none h-full">
            <img :src="icon" class="w-5 m-2" :class="[css]" draggable="false">
        </div>
    </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    icon: string
    bgCss?: string
    css?: string
    disabled?: boolean
    selected?: boolean
    color?: string
}>(), {
    disabled: false,
    selected: false,
})

const isSvg = computed(() => !props.icon.includes('/'))
</script>
<style>
</style>