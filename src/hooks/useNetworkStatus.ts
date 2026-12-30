import { useNetInfo } from '@react-native-community/netinfo';

/**
 * Hook para observar el estado de conexión del dispositivo.
 *
 * Ojo con el estado inicial: al arrancar, `isConnected` puede ser `null` mientras
 * el sistema operativo consulta la red. Por eso consideramos `isOffline` solo
 * cuando es explícitamente `false` (evita falsos carteles de "Sin conexión").
 */
export function useNetworkStatus() {
  const netInfo = useNetInfo();
  const isOffline = netInfo.isConnected === false || netInfo.isInternetReachable === false;

  return {
    isConnected: netInfo.isConnected ?? true,
    isOffline,
    connectionType: netInfo.type,
  };
}
