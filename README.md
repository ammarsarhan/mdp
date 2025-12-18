# Robot in 1D Hallway - MDP Visualization

An interactive visualization of a Markov Decision Process (MDP) solved using Value Iteration. Watch a robot navigate a 1D hallway with stochastic transitions as it learns the optimal policy to reach a goal.

## Overview

This project demonstrates fundamental reinforcement learning concepts through a simple yet illustrative scenario: a robot moving through a hallway with uncertain movements. The robot must learn the optimal policy to reach the goal position while dealing with action uncertainty.

## Problem Description

**Environment:**
- 4 positions in a 1D hallway (states 0, 1, 2, 3)
- Position 3 is the goal state
- Robot starts at position 0

**Actions:**
- LEFT: Attempt to move one position left
- RIGHT: Attempt to move one position right

**Stochastic Transitions:**
- 80% chance: Action succeeds and robot moves as intended
- 20% chance: Action fails and robot stays in place
- Robot cannot move beyond hallway boundaries

**Rewards:**
- +10 for reaching the goal (position 3)
- -1 for all other transitions (encourages shorter paths)

## Algorithm

The application uses **Value Iteration** to compute the optimal policy:

1. Initialize all state values to 0
2. Iteratively update values using the Bellman equation:
   - V(s) = max_a Σ P(s'|s,a)[R(s,a,s') + γV(s')]
3. Converge when value changes fall below threshold (θ = 0.0001)
4. Extract optimal policy by choosing actions that maximize expected value

**Parameters:**
- Discount factor (γ): 0.9
- Convergence threshold (θ): 0.0001

## Features

- **Real-time Visualization**: See the robot's current position and available actions
- **Step-by-step Simulation**: Run individual steps or full automated simulations
- **Stochastic Feedback**: Visual indication of successful vs. failed transitions
- **Policy Display**: View the computed optimal policy and state values
- **Statistics Tracking**: Monitor total reward, steps taken, and success rate
- **History Log**: Complete record of all transitions during simulation
- **Configurable Step Limit**: Prevent infinite loops with adjustable maximum steps

## Usage

### Running the Simulation

1. **Automatic Mode**: Click "Run Simulation" to watch the robot navigate automatically
2. **Manual Mode**: Click "Single Step" to advance one action at a time
3. **Reset**: Return robot to starting position and clear history

### Understanding the Display

- **Blue ring**: Indicates robot's current position
- **Green box**: Marks the goal position
- **Transition probabilities**: Shown when robot is at a position
- **Success/Fail indicators**: Color-coded feedback on last action outcome
- **Policy arrows**: Shows optimal action for each state

## Technical Details

**Built with:**
- React with TypeScript
- React Hooks (useReducer, useEffect)
- Lucide React icons
- Tailwind CSS

**Key Components:**
- State management via useReducer for predictable state updates
- Asynchronous simulation with configurable delays
- Pure functional MDP algorithm implementation
- Responsive UI with real-time updates

## Learning Outcomes

This visualization helps understand:
- How Value Iteration converges to optimal policies
- The impact of stochastic transitions on decision-making
- The role of discount factors in long-term planning
- How negative step rewards encourage efficiency
- The difference between optimal policy and actual execution due to randomness

## Example Policy

For this specific MDP, the optimal policy typically converges to:
- Position 0: RIGHT (move toward goal)
- Position 1: RIGHT (move toward goal)
- Position 2: RIGHT (move toward goal)
- Position 3: GOAL (terminal state)

Despite the optimal policy, the robot may take more steps than the minimum due to the 20% failure rate of actions.

## Extensions

Possible enhancements:
- Implement Policy Iteration as an alternative algorithm
- Add obstacles or forbidden states
- Experiment with different reward structures
- Visualize value function convergence over iterations
- Compare different discount factors
- Implement Q-Learning for model-free learning

## License

This is an educational project demonstrating MDP concepts and reinforcement learning algorithms.
