import { isRunningInExpoGo } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';

export const IS_EXPO_GO = isRunningInExpoGo() || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
