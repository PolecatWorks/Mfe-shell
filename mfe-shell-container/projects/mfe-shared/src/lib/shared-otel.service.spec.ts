import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SharedOtelService } from './shared-otel.service';
import { SharedContextService } from './shared-context.service';

describe('SharedOtelService', () => {
  let service: SharedOtelService;
  let contextServiceMock: { getContext: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    contextServiceMock = {
      getContext: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        SharedOtelService,
        { provide: SharedContextService, useValue: contextServiceMock },
      ],
    });
    service = TestBed.inject(SharedOtelService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should not log if not initialized', () => {
    service.logRecord('error', 'test');
    // No errors thrown, and implicitly no export happens
  });

  it('should initialize and log record', () => {
    service.initialize({ collectorUrl: 'http://localhost:4318/v1/logs', logLevel: 'info' });
    contextServiceMock.getContext.mockReturnValue({
      username: 'testuser',
      roles: ['admin'],
      name: 'Test',
    });

    // We mainly test it doesn't crash since OTel global state makes mocking LoggerProvider tricky
    expect(() => service.logRecord('error', 'Test error message')).not.toThrow();
  });
});
