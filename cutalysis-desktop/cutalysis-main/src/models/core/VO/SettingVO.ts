import type { Option } from "@/models/common/Option"

export interface SettingVO {
    title: string
    description: string
    groups: SettingGroupVO[]
}

export interface SettingGroupVO {
    title: string
    items: SettingItemVO[]
    active: boolean
}

// 基础设置项接口
interface BaseSettingItemVO {
    title: string
    description?: string
    active: boolean
    switchValue?: boolean
    switchCallback?: (value: boolean) => void
}

// 文本类型设置项
export interface TextSettingItemVO extends BaseSettingItemVO {
    type: SettingType.TEXT
    value: string
}

// 选择类型设置项
export interface SelectSettingItemVO extends BaseSettingItemVO {
    type: SettingType.SELECT
    value: Option | string
    options: Option[] | string[]
}

// 开关类型设置项
export interface SwitchSettingItemVO extends BaseSettingItemVO {
    type: SettingType.SWITCH
    switchValue: boolean
}

// 头像类型设置项
export interface AvatarSettingItemVO extends BaseSettingItemVO {
    type: SettingType.AVATAR
    value: string
}

// 链接类型设置项
export interface LinkSettingItemVO extends BaseSettingItemVO {
    type: SettingType.LINK
    value: (payload: MouseEvent) => void
}

// 自定义类型设置项
export interface CustomSettingItemVO extends BaseSettingItemVO {
    type: SettingType.CUSTOM
}

// 联合类型，根据type字段自动推断
export type SettingItemVO = 
    | TextSettingItemVO
    | SelectSettingItemVO
    | SwitchSettingItemVO
    | AvatarSettingItemVO
    | LinkSettingItemVO
    | CustomSettingItemVO

export enum SettingType {
    TEXT,
    SELECT,
    SWITCH,
    AVATAR,
    LINK,
    CUSTOM,
}