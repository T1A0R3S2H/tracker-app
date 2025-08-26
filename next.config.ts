import type { NextConfig } from "next";
import type { Configuration as WebpackConfig, RuleSetRule } from "webpack";
import path from "path";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: true,
  // Add this configuration to fix the warning
  outputFileTracingRoot: path.join(__dirname),
  webpack: (config: WebpackConfig) => {
    // Disable CSS processing for backend-only app
    if (config.module && config.module.rules) {
      config.module.rules.forEach((rule) => {
        const typedRule = rule as RuleSetRule;
        if (typedRule.oneOf) {
          typedRule.oneOf.forEach((oneOfRule) => {
            const typedOneOfRule = oneOfRule as RuleSetRule;
            if (Array.isArray(typedOneOfRule.use)) {
              typedOneOfRule.use = typedOneOfRule.use.filter(
                (item: any) => typeof item === 'string' ? !item.includes('css-loader') : true
              );
            }
          });
        }
      });
    }
    return config;
  },
};

export default nextConfig;
