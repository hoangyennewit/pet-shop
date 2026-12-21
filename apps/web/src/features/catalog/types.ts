export interface CategoryItem {
  id: string;
  name: string;
  parentId: string | null;
  parentName: string | null;
  icon: string;
  iconBg: string;
  status: "ACTIVE" | "HIDDEN";
  displayOrder: number;
}

export interface AttributeItem {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "HIDDEN";
  displayOrder: number;
  itemCount: number;
}

export interface CatalogMetadata {
  categories: CategoryItem[];
  brands: AttributeItem[];
  petTypes: AttributeItem[];
  ageStages: AttributeItem[];
  usageNeeds: AttributeItem[];
}
