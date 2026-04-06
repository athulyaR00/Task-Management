module.exports = {
  devServer: (devServerConfig) => {
    return {
      ...devServerConfig,
      onAfterSetupMiddleware: undefined,
      onBeforeSetupMiddleware: undefined,
    };
  },
};