import { SQLite } from '@codemirror/lang-sql';

export const SQL_TECHNIQUES = Object.freeze([
    'SELECT', 'FROM', 'DISTINCT', 'WHERE', 'Võrdlustehted',
    'AND', 'OR', 'IN', 'LIKE', 'ORDER BY', 'LIMIT', 'INNER JOIN … ON',
    'COUNT', 'SUM', 'GROUP BY', 'INSERT', 'UPDATE', 'DELETE'
]);

// SQLite validates the query before this function is called. The SQL parser
// distinguishes syntax from comments, quoted identifiers and string literals.
export function collectSqlTechniques(sql, mutation = null) {
    const found = new Set();
    const tokens = [];
    SQLite.language.parser.parse(sql).iterate({
        enter(node) {
            if (!node.node.firstChild && !node.type.isError &&
                !['LineComment', 'BlockComment'].includes(node.name)) {
                tokens.push({
                    type: node.name,
                    value: sql.slice(node.from, node.to).toUpperCase()
                });
            }
        }
    });
    return scan(tokens, found, mutation);
}

function scan(tokens, found, mutation) {
    const keyword = (token, value) => token?.type === 'Keyword' && token.value === value;
    let innerJoin = false;
    let predicate = false;
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        const next = tokens[i + 1];

        if (token.value === ';') {
            innerJoin = false;
            predicate = false;
        }
        if (token.type === 'Keyword') {
            if (['WHERE', 'ON', 'HAVING'].includes(token.value)) predicate = true;
            if (keyword(token, 'INNER') && keyword(next, 'JOIN')) innerJoin = true;
            if (innerJoin && keyword(token, 'ON')) found.add('INNER JOIN … ON');
            if (['SELECT', 'FROM', 'DISTINCT', 'WHERE', 'AND', 'OR', 'IN', 'LIKE', 'LIMIT'].includes(token.value)) {
                found.add(token.value);
            }
            for (const [first, second] of [['ORDER', 'BY'], ['GROUP', 'BY']]) {
                if (token.value === first && keyword(next, second)) {
                    found.add(first + ' ' + second);
                }
            }
            if (token.value === mutation && ['INSERT', 'UPDATE', 'DELETE'].includes(mutation)) {
                found.add(mutation);
            }
        }

        if ((mutation !== 'UPDATE' || predicate) && token.type === 'Operator' && ['=', '==', '!=', '<>', '<', '<=', '>', '>='].includes(token.value)) {
            found.add('Võrdlustehted');
        }

        if (['Keyword', 'Identifier'].includes(token.type) &&
            ['COUNT', 'SUM'].includes(token.value) && next?.value === '(') {
            found.add(token.value);
        }
    }
    return SQL_TECHNIQUES.filter(technique => found.has(technique));
}

export class SqlCoverage {
    #used = new Set();

    record(sql, mutation = null) {
        for (const technique of collectSqlTechniques(sql, mutation)) {
            this.#used.add(technique);
        }
    }

    getState() {
        const used = SQL_TECHNIQUES.filter(technique => this.#used.has(technique));
        return {
            used,
            missing: SQL_TECHNIQUES.filter(technique => !this.#used.has(technique)),
            total: SQL_TECHNIQUES.length,
            completedCount: used.length
        };
    }

    reset() {
        this.#used.clear();
    }
}
