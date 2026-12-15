import { capitalize } from '../utils/incidentOptions.js';

export const WordOptions = ({ values }) =>
  values.map((value) => (
    <option key={value} value={value}>
      {capitalize(value)}
    </option>
  ));

export const UserOptions = ({ users }) =>
  users.map(({ id, name }) => (
    <option key={id} value={id}>
      {name}
    </option>
  ));
