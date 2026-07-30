// frontend/src/types/menu.types.ts

export interface MenuItem {
    id: string;
    label: string;
    icon?: string;
    route?: string;
    children?: MenuItem[];
    permission?: string; // Permission requise pour accéder au menu
}

export interface UserMenu {
    userId: number;
    menuIds: string[];
}