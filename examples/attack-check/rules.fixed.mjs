export const canRead = (note, user) => note.owner === user;
export const validQuantity = value => Number.isInteger(value) && value >= 1 && value <= 10;
