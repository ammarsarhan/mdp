import React, { useReducer, useEffect } from 'react';
import { Play, RotateCcw, SkipForward } from 'lucide-react';

type Action = 'LEFT' | 'RIGHT' | 'GOAL';
type State = 0 | 1 | 2 | 3;

interface Transition {
  state: State;
  prob: number;
}

interface TransitionInfo {
  from: State;
  action: Action;
  to: State;
  reward: number;
  success: boolean;
  probSuccess: number;
}

interface Policy {
  [key: number]: Action;
}

interface Values {
  [key: number]: number;
}

interface AppState {
  policy: Policy;
  values: Values;
  robotPos: State;
  isRunning: boolean;
  history: TransitionInfo[];
  totalReward: number;
  iteration: number;
  convergenceInfo: string;
  lastTransition: TransitionInfo | null;
  maxSteps: number;
}

type AppAction =
  | { type: 'SET_POLICY'; payload: { policy: Policy; values: Values; iteration: number; convergenceInfo: string } }
  | { type: 'SET_ROBOT_POS'; payload: State }
  | { type: 'SET_IS_RUNNING'; payload: boolean }
  | { type: 'ADD_HISTORY'; payload: TransitionInfo }
  | { type: 'SET_HISTORY'; payload: TransitionInfo[] }
  | { type: 'ADD_REWARD'; payload: number }
  | { type: 'SET_LAST_TRANSITION'; payload: TransitionInfo | null }
  | { type: 'SET_MAX_STEPS'; payload: number }
  | { type: 'RESET' }
  | { type: 'SIMULATE_STEP'; payload: { robotPos: State; history: TransitionInfo[]; totalReward: number; lastTransition: TransitionInfo } };

// Initial state
const initialState: AppState = {
  policy: {},
  values: {},
  robotPos: 0,
  isRunning: false,
  history: [],
  totalReward: 0,
  iteration: 0,
  convergenceInfo: '',
  lastTransition: null,
  maxSteps: 100,
};

// Reducer function
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_POLICY':
      return {
        ...state,
        policy: action.payload.policy,
        values: action.payload.values,
        iteration: action.payload.iteration,
        convergenceInfo: action.payload.convergenceInfo,
      };
    
    case 'SET_ROBOT_POS':
      return {
        ...state,
        robotPos: action.payload,
      };
    
    case 'SET_IS_RUNNING':
      return {
        ...state,
        isRunning: action.payload,
      };
    
    case 'ADD_HISTORY':
      return {
        ...state,
        history: [...state.history, action.payload],
      };
    
    case 'SET_HISTORY':
      return {
        ...state,
        history: action.payload,
      };
    
    case 'ADD_REWARD':
      return {
        ...state,
        totalReward: state.totalReward + action.payload,
      };
    
    case 'SET_LAST_TRANSITION':
      return {
        ...state,
        lastTransition: action.payload,
      };
    
    case 'SET_MAX_STEPS':
      return {
        ...state,
        maxSteps: action.payload,
      };
    
    case 'RESET':
      return {
        ...state,
        robotPos: 0,
        history: [],
        totalReward: 0,
        isRunning: false,
        lastTransition: null,
      };
    
    case 'SIMULATE_STEP':
      return {
        ...state,
        robotPos: action.payload.robotPos,
        history: action.payload.history,
        totalReward: action.payload.totalReward,
        lastTransition: action.payload.lastTransition,
      };
    
    default:
      return state;
  }
}

const RobotHallwayMDP: React.FC = () => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const STATES: State[] = [0, 1, 2, 3];
  const ACTIONS: Action[] = ['LEFT', 'RIGHT'];
  const GAMMA: number = 0.9;
  const THETA: number = 0.0001;
  const GOAL_STATE: State = 3;

  const getNextState = (currentState: State, action: Action): Transition[] => {
    const transitions: Transition[] = [];
    
    if (action === 'RIGHT') {
      const nextState: State = Math.min(currentState + 1, 3) as State;
      if (nextState === currentState) {
        transitions.push({ state: currentState, prob: 1.0 });
      } else {
        transitions.push({ state: nextState, prob: 0.8 });
        transitions.push({ state: currentState, prob: 0.2 });
      }
    } else if (action === 'LEFT') {
      const nextState: State = Math.max(currentState - 1, 0) as State;
      if (nextState === currentState) {
        transitions.push({ state: currentState, prob: 1.0 });
      } else {
        transitions.push({ state: nextState, prob: 0.8 });
        transitions.push({ state: currentState, prob: 0.2 });
      }
    }
    
    return transitions;
  };

  const getReward = (nextState: State): number => {
    if (nextState === GOAL_STATE) {
      return 10;
    }
    return -1;
  };

  const valueIteration = (): void => {
    const V: Values = {};
    STATES.forEach(s => V[s] = 0);
    
    let iter = 0;
    let delta: number;
    
    do {
      delta = 0;
      const newV: Values = { ...V };
      
      for (const currentState of STATES) {
        if (currentState === GOAL_STATE) continue;
        
        let maxValue = -Infinity;
        
        for (const action of ACTIONS) {
          let actionValue = 0;
          const transitions = getNextState(currentState, action);
          
          for (const { state: nextState, prob } of transitions) {
            const reward = getReward(nextState);
            actionValue += prob * (reward + GAMMA * V[nextState]);
          }
          
          maxValue = Math.max(maxValue, actionValue);
        }
        
        newV[currentState] = maxValue;
        delta = Math.max(delta, Math.abs(newV[currentState] - V[currentState]));
      }
      
      Object.assign(V, newV);
      iter++;
    } while (delta > THETA && iter < 1000);
    
    const pol: Policy = {};
    for (const currentState of STATES) {
      if (currentState === GOAL_STATE) {
        pol[currentState] = 'GOAL';
        continue;
      }
      
      let bestAction: Action | null = null;
      let bestValue = -Infinity;
      
      for (const action of ACTIONS) {
        let actionValue = 0;
        const transitions = getNextState(currentState, action);
        
        for (const { state: nextState, prob } of transitions) {
          const reward = getReward(nextState);
          actionValue += prob * (reward + GAMMA * V[nextState]);
        }
        
        if (actionValue > bestValue) {
          bestValue = actionValue;
          bestAction = action;
        }
      }
      
      if (bestAction) {
        pol[currentState] = bestAction;
      }
    }
    
    dispatch({
      type: 'SET_POLICY',
      payload: {
        policy: pol,
        values: V,
        iteration: iter,
        convergenceInfo: `Converged in ${iter} iterations (delta < ${THETA})`
      }
    });
  };

  useEffect(() => {
    valueIteration();
  }, []);

  const simulateStep = (): boolean => {
    if (state.robotPos === GOAL_STATE || state.history.length >= state.maxSteps) {
      dispatch({ type: 'SET_IS_RUNNING', payload: false });
      return false;
    }
    
    const action = state.policy[state.robotPos];
    if (!action || action === 'GOAL') return false;
    
    const transitions = getNextState(state.robotPos, action);
    
    const rand = Math.random();
    let cumProb = 0;
    let nextState: State = state.robotPos;
    let wasSuccessful = false;
    
    for (const { state: transState, prob } of transitions) {
      cumProb += prob;
      if (rand < cumProb) {
        nextState = transState;
        wasSuccessful = (nextState !== state.robotPos);
        break;
      }
    }
    
    const reward = getReward(nextState);
    
    const transitionInfo: TransitionInfo = {
      from: state.robotPos,
      action: action,
      to: nextState,
      reward: reward,
      success: wasSuccessful,
      probSuccess: transitions.find(t => t.state !== state.robotPos)?.prob || 0
    };
    
    dispatch({
      type: 'SIMULATE_STEP',
      payload: {
        robotPos: nextState,
        history: [...state.history, transitionInfo],
        totalReward: state.totalReward + reward,
        lastTransition: transitionInfo
      }
    });
    
    return nextState !== GOAL_STATE && state.history.length + 1 < state.maxSteps;
  };

  const runSimulation = async (): Promise<void> => {
    dispatch({ type: 'SET_IS_RUNNING', payload: true });
    
    let currentPos: State = state.robotPos;
    let currentHistory: TransitionInfo[] = [...state.history];
    let currentTotalReward: number = state.totalReward;
    
    while (currentPos !== GOAL_STATE && currentHistory.length < state.maxSteps) {
      await new Promise<void>(resolve => setTimeout(resolve, 600));
      
      if (currentPos === GOAL_STATE || currentHistory.length >= state.maxSteps) {
        break;
      }
      
      const action = state.policy[currentPos];
      if (!action || action === 'GOAL') break;
      
      const transitions = getNextState(currentPos, action);
      
      const rand = Math.random();
      let cumProb = 0;
      let nextState: State = currentPos;
      let wasSuccessful = false;
      
      for (const { state: transState, prob } of transitions) {
        cumProb += prob;
        if (rand < cumProb) {
          nextState = transState;
          wasSuccessful = (nextState !== currentPos);
          break;
        }
      }
      
      const reward = getReward(nextState);
      
      const transitionInfo: TransitionInfo = {
        from: currentPos,
        action: action,
        to: nextState,
        reward: reward,
        success: wasSuccessful,
        probSuccess: transitions.find(t => t.state !== currentPos)?.prob || 0
      };
      
      currentHistory = [...currentHistory, transitionInfo];
      currentTotalReward += reward;
      currentPos = nextState;
      
      dispatch({
        type: 'SIMULATE_STEP',
        payload: {
          robotPos: currentPos,
          history: currentHistory,
          totalReward: currentTotalReward,
          lastTransition: transitionInfo
        }
      });
    }
    
    dispatch({ type: 'SET_IS_RUNNING', payload: false });
  };

  const manualStep = (): void => {
    if (state.robotPos !== GOAL_STATE && state.history.length < state.maxSteps) {
      simulateStep();
    }
  };

  const reset = (): void => {
    dispatch({ type: 'RESET' });
  };

  const getTransitionProbabilities = (currentState: State, action: Action): Transition[] | null => {
    if (currentState === GOAL_STATE) return null;
    const transitions = getNextState(currentState, action);
    return transitions;
  };

  return (
    <div className="h-screen">
      <div className="w-full h-full">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Robot in 1D Hallway</h1>
          <p className="text-gray-600 mb-6">MDP Solution using Value Iteration</p>
          
          {/* Hallway Visualization */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Hallway</h2>
            <div className="flex gap-2 justify-center items-end">
              {STATES.map(stateNum => {
                const currentAction = state.policy[stateNum];
                const transitions = currentAction && currentAction !== 'GOAL' ? getTransitionProbabilities(stateNum, currentAction) : null;
                
                return (
                  <div key={stateNum} className="flex flex-col items-center">
                    <div className={`w-32 h-40 border-4 rounded-lg flex flex-col items-center justify-center transition-all ${
                      stateNum === GOAL_STATE 
                        ? 'border-green-500 bg-green-50' 
                        : 'border-gray-300 bg-gray-50'
                    } ${state.robotPos === stateNum ? 'ring-4 ring-blue-400' : ''}`}>
                      {state.robotPos === stateNum && (
                        <div className="text-sm mb-2">Robot is here.</div>
                      )}
                      <div className="text-sm font-medium text-gray-600">
                        Position {stateNum}
                      </div>
                      {stateNum === GOAL_STATE && (
                        <div className="text-xs text-green-600 font-semibold mt-1">GOAL</div>
                      )}
                      
                      {transitions && state.robotPos === stateNum && (
                        <div className="mt-2 text-xs text-gray-500 bg-white p-2 rounded border">
                          {transitions.map((t, i) => (
                            <div key={i}>
                              {t.state === stateNum ? 'Stay' : currentAction}: {(t.prob * 100).toFixed(0)}%
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-4 text-center">
                      <div className="text-xs text-gray-500">Policy:</div>
                      <div className="mt-1 text-sm">
                        {state.policy[stateNum] === 'LEFT' && "Go left"}
                        {state.policy[stateNum] === 'RIGHT' && "Go right"}
                        {state.policy[stateNum] === 'GOAL' && 'Goal'}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        V: {state.values[stateNum]?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Last Transition Info */}
          {state.lastTransition && (
            <div className={`mb-6 p-4 rounded-lg border-2 ${
              state.lastTransition.success 
                ? 'bg-green-50 border-green-300' 
                : 'bg-orange-50 border-orange-300'
            }`}>
              <h3 className="font-semibold mb-2">Last Action Result:</h3>
              <p className="text-sm">
                <span className="font-medium">Position {state.lastTransition.from}</span>
                <span className="mx-2 text-blue-600 font-bold">{state.lastTransition.action}</span>
                <span className='mr-2'>to</span>
                <span className="font-medium">Position {state.lastTransition.to}</span>
                {state.lastTransition.success ? (
                  <span className="ml-3 text-green-600">Success! (80% chance)</span>
                ) : (
                  <span className="ml-3 text-orange-600">Failed - Stayed in place (20% chance)</span>
                )}
                <span className="ml-3">Reward: <span className={state.lastTransition.reward > 0 ? 'text-green-600' : 'text-red-600'}>{state.lastTransition.reward > 0 ? '+' : ''}{state.lastTransition.reward}</span></span>
              </p>
            </div>
          )}

          {/* Max Steps Control */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Maximum Steps Limit: {state.maxSteps}
            </label>
            <input
              type="range"
              min="10"
              max="200"
              value={state.maxSteps}
              onChange={(e) => dispatch({ type: 'SET_MAX_STEPS', payload: parseInt(e.target.value) })}
              disabled={state.isRunning}
              className="w-full"
            />
            <p className="text-xs text-gray-500 mt-1">
              Prevents infinite loops due to stochastic transitions
            </p>
          </div>

          {/* Controls */}
          <div className="flex gap-4 mb-6 justify-center">
            <button
              onClick={runSimulation}
              disabled={state.isRunning || state.robotPos === GOAL_STATE || state.history.length >= state.maxSteps}
              className="text-sm flex items-center gap-2 px-6 bg-black text-white rounded-lg hover:bg-black/70 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              <Play className="size-4" />
              Run Simulation
            </button>
            <button
              onClick={manualStep}
              disabled={state.isRunning || state.robotPos === GOAL_STATE || state.history.length >= state.maxSteps}
              className="text-sm flex items-center gap-2 px-6 bg-black text-white rounded-lg hover:bg-black/70 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              <SkipForward className="size-4" />
              Single Step
            </button>
            <button
              onClick={reset}
              disabled={state.isRunning}
              className="text-sm flex items-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              <RotateCcw className="size-4" />
              Reset
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600">Current Position</div>
              <div className="text-lg font-semibold text-blue-600">{state.robotPos}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600">Total Reward</div>
              <div className="text-lg font-semibold">{state.totalReward.toFixed(2)}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600">Steps Taken</div>
              <div className="text-lg font-semibold">{state.history.length}/{state.maxSteps}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600">Success Rate</div>
              <div className="text-lg font-semibold">
                {state.history.length > 0 ? ((state.history.filter(h => h.success).length / state.history.length) * 100).toFixed(0) : 0}%
              </div>
            </div>
          </div>

          {/* History */}
          {state.history.length > 0 && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-3">Simulation History</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {state.history.map((step, idx) => (
                  <div key={idx} className={`flex items-center gap-3 text-sm p-2 rounded ${
                    step.success ? 'bg-white' : 'bg-orange-50'
                  }`}>
                    <span className="font-medium text-gray-500">Step {idx + 1}:</span>
                    <span>Pos {step.from}</span>
                    <span className="text-blue-600 font-semibold">({step.action})</span>
                    <span>to</span>
                    <span>Pos {step.to}</span>
                    {step.success ? (
                      <span className="text-green-600 text-xs">Success</span>
                    ) : (
                      <span className="text-orange-600 text-xs">Failed</span>
                    )}
                    <span className={`ml-auto font-semibold ${step.reward > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {step.reward > 0 ? '+' : ''}{step.reward}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.robotPos === GOAL_STATE && (
            <div className="mt-6 p-4 bg-green-100 border-2 border-green-500 rounded-lg text-center">
              <p className="text-lg font-bold text-green-800">Goal Reached!</p>
              <p className="text-sm text-green-700">Total reward: {state.totalReward.toFixed(2)} in {state.history.length} steps</p>
            </div>
          )}

          {state.history.length >= state.maxSteps && state.robotPos !== GOAL_STATE && (
            <div className="mt-6 p-4 bg-orange-100 border-2 border-orange-500 rounded-lg text-center">
              <p className="text-lg font-bold text-orange-800">Maximum Steps Reached</p>
              <p className="text-sm text-orange-700">
                Hit the step limit due to stochastic transitions. Try increasing the max steps or reset to try again.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RobotHallwayMDP;
