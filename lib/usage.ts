import usageData from "@/app/data/usage.json"
import { validateUsageStats, type UsageStats } from "./usage-shared"

export const usageStats: UsageStats = validateUsageStats(usageData as UsageStats)
