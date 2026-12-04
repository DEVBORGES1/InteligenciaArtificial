/** Element ids that link an UnderlineTabs tab to its panel (aria-controls / aria-labelledby). */
export const tabId = (base: string, value: string) => `${base}-tab-${value}`;
export const tabPanelId = (base: string, value: string) => `${base}-panel-${value}`;
