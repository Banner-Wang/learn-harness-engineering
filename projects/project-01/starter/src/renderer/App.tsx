import { useCallback, useEffect, useState } from 'react';
import { DocumentList } from './components/DocumentList';
import { QuestionPanel } from './components/QuestionPanel';
import { StatusBar } from './components/StatusBar';
import { AppStatus, Document, QAHistory } from '../shared/types';

export function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [appStatus, setAppStatus] = useState<AppStatus>({
    documentsLoaded: 0,
    indexStatus: 'idle',
    lastActivity: '',
    dataDir: '',
  });
  const [history, setHistory] = useState<QAHistory[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshDocuments = useCallback(async () => {
    try {
      const docs = await window.knowledgeBase.documents.list();
      setDocuments(docs);
      const status = await window.knowledgeBase.app.status();
      setAppStatus(status);
      setHistory(await window.knowledgeBase.qa.history());
    } catch (err) {
      console.error('Failed to refresh documents:', err);
      setError(err instanceof Error ? err.message : 'Failed to refresh documents.');
    }
  }, []);

  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  const handleImport = useCallback(async () => {
    setError(null);
    setIsImporting(true);
    try {
      const filePaths = await window.knowledgeBase.documents.select();
      if (filePaths.length === 0) return;

      for (const filePath of filePaths) {
        await window.knowledgeBase.documents.import(filePath);
      }

      await window.knowledgeBase.indexing.start();
      await refreshDocuments();
    } catch (err) {
      console.error('Import failed:', err);
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setIsImporting(false);
    }
  }, [refreshDocuments]);

  const handleSelectDocument = useCallback((doc: Document) => {
    setSelectedDoc(doc);
  }, []);

  const handleAskQuestion = useCallback(async (question: string) => {
    setError(null);
    setIsAsking(true);
    try {
      await window.knowledgeBase.qa.ask(question);
      setHistory(await window.knowledgeBase.qa.history());
      setAppStatus(await window.knowledgeBase.app.status());
    } catch (err) {
      console.error('Q&A failed:', err);
      setError(err instanceof Error ? err.message : 'Q&A failed.');
    } finally {
      setIsAsking(false);
    }
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header style={{
        padding: '12px 20px',
        background: '#172033',
        borderBottom: '1px solid #263348',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <h1 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Knowledge Base</h1>
        <button
          onClick={refreshDocuments}
          style={{
            padding: '6px 14px',
            background: '#263348',
            color: '#e0e0e0',
            border: '1px solid #3b4b66',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          Refresh
        </button>
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left panel: Document list */}
        <div style={{
          width: '280px',
          borderRight: '1px solid #263348',
          display: 'flex',
          flexDirection: 'column',
          background: '#172033',
        }}>
          <div style={{
            padding: '10px 16px',
            borderBottom: '1px solid #263348',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span style={{ fontSize: '13px', fontWeight: 500, color: '#b8c3d8' }}>
              Documents ({documents.length})
            </span>
            <button
              onClick={handleImport}
              disabled={isImporting}
              style={{
                padding: '4px 10px',
                background: isImporting ? '#3b4b66' : '#2d6cdf',
                color: '#fff',
                border: 'none',
                borderRadius: '3px',
                cursor: isImporting ? 'default' : 'pointer',
                fontSize: '12px',
              }}
            >
              {isImporting ? 'Importing' : '+ Import'}
            </button>
          </div>
          <DocumentList
            documents={documents}
            onSelect={handleSelectDocument}
            selectedId={selectedDoc?.id ?? null}
          />
        </div>

        {/* Right panel: Q&A workspace */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#0f1729' }}>
          <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
            <div style={{ maxWidth: '860px', margin: '0 auto' }}>
              <div style={{ marginBottom: '18px' }}>
                <div style={{ fontSize: '12px', color: '#8fa0bd', marginBottom: '4px' }}>
                  {selectedDoc ? `Selected: ${selectedDoc.title}` : 'Ask across all indexed documents'}
                </div>
                <h2 style={{ fontSize: '22px', lineHeight: 1.25, margin: 0 }}>
                  Knowledge Base Q&A
                </h2>
              </div>

              {error && (
                <div style={{
                  padding: '10px 12px',
                  marginBottom: '14px',
                  background: '#402026',
                  border: '1px solid #7a3844',
                  borderRadius: '6px',
                  color: '#ffd5dc',
                  fontSize: '13px',
                }}>
                  {error}
                </div>
              )}

              {history.length === 0 ? (
                <div style={{
                  padding: '28px',
                  border: '1px solid #263348',
                  borderRadius: '8px',
                  background: '#172033',
                  color: '#aeb9cc',
                  lineHeight: 1.6,
                }}>
                  Import `.txt` or `.md` documents from the left panel, then ask a question here.
                  The app stores document files, extracted text, chunks, and Q&A history in the local data directory.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {[...history].reverse().map((item, index) => (
                    <div
                      key={`${item.response.timestamp}-${index}`}
                      style={{
                        padding: '16px',
                        background: '#172033',
                        borderRadius: '8px',
                        border: '1px solid #263348',
                      }}
                    >
                      <div style={{ color: '#f1f5fb', fontSize: '14px', fontWeight: 600, marginBottom: '10px' }}>
                        {item.question}
                      </div>
                      <div style={{ fontSize: '14px', lineHeight: 1.6, color: '#d9e2f1' }}>
                        {item.response.answer}
                      </div>
                      {item.response.citations.length > 0 && (
                        <div style={{ marginTop: '12px', fontSize: '12px', color: '#aab7cf' }}>
                          <strong>Citations</strong>
                          {item.response.citations.map((citation, citationIndex) => (
                            <div
                              key={`${citation.documentId}-${citation.chunkIndex}-${citationIndex}`}
                              style={{
                                marginTop: '6px',
                                paddingLeft: '10px',
                                borderLeft: '2px solid #2d6cdf',
                                lineHeight: 1.45,
                              }}
                            >
                              {citation.documentTitle} (chunk {citation.chunkIndex}): {citation.excerpt}
                            </div>
                          ))}
                        </div>
                      )}
                      <div style={{ marginTop: '10px', fontSize: '11px', color: '#71819c' }}>
                        Confidence: {Math.round(item.response.confidence * 100)}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ maxWidth: '908px', width: '100%', margin: '0 auto' }}>
            {isAsking && (
              <div style={{ padding: '0 24px 8px', color: '#8fa0bd', fontSize: '12px' }}>
                Thinking with indexed documents...
              </div>
            )}
            <QuestionPanel onAsk={handleAskQuestion} disabled={isAsking || documents.length === 0} />
          </div>
        </div>
      </div>

      <StatusBar status={appStatus} />
    </div>
  );
}
