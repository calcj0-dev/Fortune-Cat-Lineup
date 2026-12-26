import { strengthTests } from './run';

strengthTests(false, [['easy', 'easy', [112, 85, 3]], ['normal', 'easy', [172, 11, 17]], ['normal', 'normal', [57, 61, 82]]]);
strengthTests(true, [['easy', 'easy', [49, 51, 0]], ['normal', 'easy', [90, 7, 3]], ['normal', 'normal', [43, 45, 12]]]);
