export let isShuttingDown = false;

export const requestShutdown = () => {
  isShuttingDown = true;
};