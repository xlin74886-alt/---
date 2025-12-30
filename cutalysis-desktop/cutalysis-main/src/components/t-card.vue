<script lang="ts" setup>

const props = defineProps<{
    title?: string
    titleClick?: Function
}>()
const model = defineModel<boolean>({required: true, default: true})

function update() {
    if (props.titleClick) {
        props.titleClick()
    } else {
        model.value = !model.value
    }
}

</script>
<template>
    <div class="flex flex-col bg-gray-800 border border-white/10 rounded-lg overflow-hidden shrink-0">
        <div class="flex items-center justify-between px-3 py-1 bg-gray-950 relative cursor-pointer"
            @click.stop="update">
            <slot name="title">
                <div v-if="title" class="text-xs text-gray-400">{{ title }}</div>
            </slot>
            <img src="@/assets/icons/topbar/chevron.png"
                class="w-4 h-4 "
                :class="{'-rotate-90': titleClick || !model}"/>
            <t-ripple />
        </div>
        <div v-show="model" class="relative">
            <slot></slot>
        </div>
    </div>
</template>