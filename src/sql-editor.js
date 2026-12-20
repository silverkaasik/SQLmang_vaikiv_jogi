import { basicSetup } from 'codemirror';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { sql, SQLite } from '@codemirror/lang-sql';
import { ifNotIn } from '@codemirror/autocomplete';
import { oneDark } from '@codemirror/theme-one-dark';

export function buildCompletionSchema(schema) {
    return Object.fromEntries(schema.map(table => [
        table.name,
        table.columns.map(column => ({
            label: column.name,
            type: 'property',
            detail: column.type || 'määramata tüüp'
        }))
    ]));
}

// Lisame kvalifitseerimata veerusoovitused, nt SELECT station_id.
// Tabelinime sisestamisel ja punkti järel kasutame SQL mooduli enda soovitusi.
export function unqualifiedColumnSource(schema) {
    const byName = new Map();
    for (const table of schema) {
        for (const column of table.columns) {
            const names = byName.get(column.name) ?? [];
            names.push(table.name + ' · ' + (column.type || 'määramata'));
            byName.set(column.name, names);
        }
    }

    return ifNotIn(['String', 'LineComment', 'BlockComment'], context => {
        const word = context.matchBefore(/[a-zA-Z_0-9]*/);
        if (!word || (word.from === word.to && !context.explicit)) return null;
        const before = context.state.sliceDoc(0, word.from);
        if (/\.\s*$/.test(before) || /\b(?:FROM|JOIN|INTO|UPDATE)\s*$/i.test(before)) {
            return null;
        }
        return {
            from: word.from,
            options: [...byName].map(([label, details]) => ({
                label,
                type: 'property',
                detail: details.join(', ')
            })),
            validFor: /^[a-zA-Z_0-9]*$/
        };
    });
}

export function createSqlEditor(parent, { onRun = () => {} } = {}) {
    const language = new Compartment();
    let schemaKey = '';
    const sqlLanguage = schema => [
        sql({
            dialect: SQLite,
            schema: buildCompletionSchema(schema),
            upperCaseKeywords: true
        }),
        SQLite.language.data.of({ autocomplete: unqualifiedColumnSource(schema) })
    ];

    const theme = EditorView.theme({
        '&': {
            fontSize: '16px',
            color: '#ffffff',
            backgroundColor: '#0a1c1c',
            border: '1px solid #527474',
            borderRadius: '6px'
        },
        '&.cm-focused': { outline: '2px solid #87c9a5', outlineOffset: '2px' },
        '.cm-scroller': {
            fontFamily: 'monospace',
            minHeight: '190px',
            maxHeight: '360px',
            overflow: 'auto'
        },
        '.cm-content': { padding: '12px 0', caretColor: '#ffffff' },
        '.cm-gutters': { color: '#95b3b0', backgroundColor: '#102a2a' },
        '.cm-activeLine': { backgroundColor: '#193737' },
        '.cm-activeLineGutter': { backgroundColor: '#193737' },
        '.cm-tooltip-autocomplete': { backgroundColor: '#193737', border: '1px solid #527474' },
        '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#365959', color: '#ffffff' }
    }, { dark: true });

    const view = new EditorView({
        state: EditorState.create({
            doc: '',
            extensions: [
                basicSetup,
                oneDark,
                theme,
                language.of(sqlLanguage([])),
                EditorView.contentAttributes.of({
                    'aria-labelledby': 'query-label',
                    'aria-multiline': 'true',
                    spellcheck: 'false'
                }),
                keymap.of([{
                    key: 'Mod-Enter',
                    run: () => { onRun(); return true; }
                }])
            ]
        }),
        parent
    });

    return {
        getValue() {
            return view.state.doc.toString();
        },
        setValue(value) {
            view.dispatch({
                changes: { from: 0, to: view.state.doc.length, insert: value },
                selection: { anchor: value.length }
            });
        },
        focus() {
            view.focus();
        },
        setSchema(schema) {
            const nextKey = JSON.stringify(schema);
            if (nextKey !== schemaKey) {
                schemaKey = nextKey;
                view.dispatch({ effects: language.reconfigure(sqlLanguage(schema)) });
            }
        }
    };
}
